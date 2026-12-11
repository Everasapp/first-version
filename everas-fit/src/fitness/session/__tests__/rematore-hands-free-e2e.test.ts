/**
 * E2E-style flow for real catalog exercise "Rematore con manubri"
 * (intermediate: 10 reps × 2 sets) — catches the production bug where
 * bilateral misclassification started 45–50s rest after the first arm.
 */
import { describe, expect, it, beforeEach, vi } from "vitest";
import { getExercise } from "../../catalog/exercises";
import { resolveLaterality, isContinuousUnilateralHold } from "../../laterality";
import { lateralityForItem, sideSwitchMessage } from "../sessionLaterality";
import { decideAfterSideComplete } from "../unilateralSideFlow";
import { INTERMEDIATE_SESSION_01_TOTAL_BODY_A } from "../../engine/sessions/intermediate";
import {
  WORKOUT_MUSIC_SRC,
  unlockWorkoutMusic,
  startWorkoutMusic,
  stopWorkoutMusic,
  __musicDebugState,
  setWorkoutMusicEnabled,
  setWorkoutMusicVolume,
} from "@/src/lib/audio/workoutMusic";
import type { ResolvedExercise } from "../../types";

const REMATORE_ID = "ex-db-row";

describe("Rematore con manubri — classification (production root cause)", () => {
  it("is unilateral_sequential with arm side labels (not bilateral)", () => {
    const ex = getExercise(REMATORE_ID)!;
    expect(ex.nameIt).toBe("Rematore con manubri");
    expect(ex.laterality).toBe("unilateral_sequential");

    const lat = resolveLaterality(ex.id, {
      laterality: ex.laterality,
      sideLabels: ex.sideLabels,
    });
    expect(lat.protocol).toBe("unilateral_sequential");
    expect(lat.sequentialSides).toBe(2);
    expect(lat.sideLabels.first).toMatch(/braccio destro/i);
    expect(lat.sideLabels.second).toMatch(/braccio sinistro/i);
    expect(lat.sideSwitchSec).toBe(0);
  });

  it("bodyweight rematore variant is also sequential", () => {
    const lat = resolveLaterality("ex-db-row-bodyweight");
    expect(lat.protocol).toBe("unilateral_sequential");
    expect(lat.sequentialSides).toBe(2);
  });
});

describe("Rematore — intermediate prescription 10×2", () => {
  it("appears in intermediate Total Body A as 2×10 reps (not continuous hold)", () => {
    const session = INTERMEDIATE_SESSION_01_TOTAL_BODY_A;
    const slot = session.slots.find((s) => s.exerciseId === REMATORE_ID);
    expect(slot).toBeTruthy();
    expect(slot!.setsOverride).toBe(2);
    expect(slot!.repsOverride).toBe(10);
    expect(slot!.restSecOverride).toBe(50);
    expect(slot!.durationSecOverride ?? null).toBeNull();

    const definition = getExercise(REMATORE_ID)!;
    const item: ResolvedExercise = {
      definition,
      block: "main",
      sets: slot!.setsOverride ?? 2,
      reps: slot!.repsOverride ?? 10,
      durationSec: null,
      restSec: slot!.restSecOverride ?? 50,
      loadKg: null,
    };
    const lat = lateralityForItem(item);
    expect(lat.protocol).toBe("unilateral_sequential");
    expect(
      isContinuousUnilateralHold(lat.protocol, {
        durationSec: item.durationSec,
        reps: item.reps,
      }),
    ).toBe(false);
  });
});

describe("Rematore — full hands-free sequence 10 reps × 2 sets", () => {
  it("serie 1: first arm → immediate change → second arm → serie 2 without rest", () => {
    const ex = getExercise(REMATORE_ID)!;
    const lat = resolveLaterality(ex.id, {
      laterality: ex.laterality,
      sideLabels: ex.sideLabels,
    });
    const restSec = 50; // used only between exercises, not between sets
    const sets = 2;
    const sidesTotal = 2;

    // After 10 reps arm 1 (sideIndex 0)
    const afterFirstArm = decideAfterSideComplete({
      protocol: lat.protocol,
      sideIndex: 0,
      sidesTotal,
      setIndex: 0,
      sets,
      restSec,
      continuousHold: false,
      lat,
    });

    expect(afterFirstArm.kind).toBe("immediate_side_change");
    if (afterFirstArm.kind !== "immediate_side_change") return;

    expect(afterFirstArm.nextSideIndex).toBe(1);
    expect(afterFirstArm.restSecBetweenSides).toBe(0);
    expect(afterFirstArm.setIndexAdvances).toBe(false);
    expect(afterFirstArm.enterTimedSideSwitch).toBe(false);
    expect(afterFirstArm.startPrepCountdown).toBe(false);
    expect(afterFirstArm.keepMusicPlaying).toBe(true);
    expect(afterFirstArm.changeMessage).toBe(sideSwitchMessage(lat));
    expect(afterFirstArm.changeMessage).toMatch(/Cambio, passa al braccio sinistro/i);
    expect(afterFirstArm.changeMessage).not.toMatch(/recuper|secondi|45|10/i);

    // After 10 reps arm 2 → next set immediately (no 45–50s rest)
    const afterSecondArm = decideAfterSideComplete({
      protocol: lat.protocol,
      sideIndex: 1,
      sidesTotal,
      setIndex: 0,
      sets,
      restSec,
      continuousHold: false,
      lat,
      moreExercises: true,
    });

    expect(afterSecondArm.kind).toBe("next_set_immediate");
    if (afterSecondArm.kind !== "next_set_immediate") return;
    expect(afterSecondArm.nextSetIndex).toBe(1);
    expect(afterSecondArm.restSecBetweenSets).toBe(0);
    expect(afterSecondArm.startPrepCountdown).toBe(false);
    expect(afterSecondArm.keepMusicPlaying).toBe(true);
  });

  it("serie 2: both arms then exercise complete (rest only before next exercise)", () => {
    const ex = getExercise(REMATORE_ID)!;
    const lat = resolveLaterality(ex.id, {
      laterality: ex.laterality,
      sideLabels: ex.sideLabels,
    });

    const midSet2 = decideAfterSideComplete({
      protocol: lat.protocol,
      sideIndex: 0,
      sidesTotal: 2,
      setIndex: 1,
      sets: 2,
      restSec: 50,
      continuousHold: false,
      lat,
    });
    expect(midSet2.kind).toBe("immediate_side_change");
    if (midSet2.kind === "immediate_side_change") {
      expect(midSet2.restSecBetweenSides).toBe(0);
      expect(midSet2.setIndexAdvances).toBe(false);
    }

    const endSet2 = decideAfterSideComplete({
      protocol: lat.protocol,
      sideIndex: 1,
      sidesTotal: 2,
      setIndex: 1,
      sets: 2,
      restSec: 50,
      continuousHold: false,
      lat,
      moreExercises: true,
    });
    expect(endSet2.kind).toBe("exercise_complete");
    if (endSet2.kind === "exercise_complete") {
      expect(endSet2.restSecBeforeNextExercise).toBe(50);
    }

    const lastExercise = decideAfterSideComplete({
      protocol: lat.protocol,
      sideIndex: 1,
      sidesTotal: 2,
      setIndex: 1,
      sets: 2,
      restSec: 50,
      continuousHold: false,
      lat,
      moreExercises: false,
    });
    expect(lastExercise.kind).toBe("exercise_complete");
    if (lastExercise.kind === "exercise_complete") {
      expect(lastExercise.restSecBeforeNextExercise).toBe(0);
    }
  });

  it("never treats first arm completion as set rest when sequential", () => {
    const lat = resolveLaterality(REMATORE_ID);
    // Production bug under bilateral: sidesTotal 1 → next set / rest after first arm.
    const bugIfBilateral = decideAfterSideComplete({
      protocol: "bilateral_simultaneous",
      sideIndex: 0,
      sidesTotal: 1,
      setIndex: 0,
      sets: 2,
      restSec: 45,
      continuousHold: false,
      lat,
    });
    expect(bugIfBilateral.kind).toBe("next_set_immediate");

    const correct = decideAfterSideComplete({
      protocol: lat.protocol,
      sideIndex: 0,
      sidesTotal: lat.sequentialSides,
      setIndex: 0,
      sets: 2,
      restSec: 45,
      continuousHold: false,
      lat,
    });
    expect(correct.kind).toBe("immediate_side_change");
  });
});

describe("workout music — unlock must not cancel start (regression)", () => {
  beforeEach(() => {
    stopWorkoutMusic();
    setWorkoutMusicEnabled(true);
    setWorkoutMusicVolume(0.45);
  });

  it("keeps the existing local track (no replacement)", () => {
    expect(WORKOUT_MUSIC_SRC.startsWith("/audio/workout-loop.mp3")).toBe(true);
  });

  it("start after unlock wins over stale warm-up pause", async () => {
    const play = vi.fn().mockResolvedValue(undefined);
    class FakeAudio {
      loop = false;
      preload = "";
      volume = 0;
      paused = true;
      currentTime = 0;
      src = "";
      constructor(src?: string) {
        this.src = src ?? "";
      }
      play = () => {
        this.paused = false;
        return play();
      };
      pause = () => {
        this.paused = true;
      };
      setAttribute() {}
    }
    vi.stubGlobal("Audio", FakeAudio);

    unlockWorkoutMusic();
    startWorkoutMusic();
    await Promise.resolve();
    await Promise.resolve();

    const state = __musicDebugState();
    expect(state.desiredPlaying).toBe(true);
    expect(state.enabled).toBe(true);
    vi.unstubAllGlobals();
  });
});
