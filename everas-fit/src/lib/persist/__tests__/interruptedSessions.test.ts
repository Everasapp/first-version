import { beforeEach, describe, expect, it } from "vitest";
import {
  discardAllIncompleteWorkouts,
  finishPendingWalk,
  readPendingActivities,
} from "../interruptedSessions";
import {
  clearLiveWalkSnapshot,
  replaceWalkHistory,
  saveLiveWalkSnapshot,
  readWalkHistory,
} from "@/src/walk/storage";
import { clearLiveSessionSnapshot } from "@/src/fitness/session/livePersistence";
import {
  readWorkoutHistory,
  replaceWorkoutHistory,
  upsertWorkoutSession,
} from "@/src/fitness/storage";
import type { WorkoutSessionRecord } from "@/src/fitness/types";

describe("interrupted walk persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replaceWalkHistory([]);
    clearLiveWalkSnapshot();
  });

  it("exposes pending walk and finishes as partial without inventing steps", () => {
    saveLiveWalkSnapshot({
      id: "walk-1",
      startedAt: "2026-12-14T09:00:00.000Z",
      updatedAt: Date.now(),
      elapsedActiveMs: 120_000,
      steps: 450,
      distanceMeters: 320,
      distanceSource: "gps",
      caloriesKcal: 18,
      paused: false,
      motionInterrupted: true,
      gpsUnavailable: false,
      lastLat: null,
      lastLng: null,
    });

    const pending = readPendingActivities();
    expect(pending).toHaveLength(1);
    expect(pending[0]?.kind).toBe("walk");
    if (pending[0]?.kind === "walk") {
      expect(pending[0].steps).toBe(450);
    }

    const saved = finishPendingWalk();
    expect(saved?.status).toBe("partial");
    expect(saved?.steps).toBe(450);
    expect(saved?.durationSec).toBe(120);
    expect(readWalkHistory()).toHaveLength(1);
    expect(readPendingActivities()).toHaveLength(0);
  });
});

describe("discardAllIncompleteWorkouts", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replaceWorkoutHistory([]);
    clearLiveSessionSnapshot();
  });

  it("clears live resume + incomplete history and keeps completed rows", () => {
    const completed: WorkoutSessionRecord = {
      id: "ws-done",
      programId: "prog",
      programWeek: 1,
      sessionName: "A",
      sessionIndex: 0,
      sessionKind: "primary",
      advancesCursor: true,
      startedAt: "2026-12-17T10:00:00.000Z",
      endedAt: "2026-12-17T10:30:00.000Z",
      durationSec: 1800,
      exercises: [],
      completionPercent: 100,
      overallFeedback: "ok",
      difficultyRating: null,
      problematicExerciseIds: [],
      interruptedForPain: false,
      status: "completed",
    };
    const partial: WorkoutSessionRecord = {
      ...completed,
      id: "ws-partial",
      completionPercent: 20,
      status: "partial",
      advancesCursor: false,
      overallFeedback: null,
    };
    const liveInProgress: WorkoutSessionRecord = {
      ...partial,
      id: "ws-live",
      status: "in_progress",
      completionPercent: 10,
    };
    replaceWorkoutHistory([partial, completed]);
    upsertWorkoutSession(liveInProgress);

    // Minimal valid live snapshot so Home resume prompt appears.
    window.localStorage.setItem(
      "everasfit-live-session-v1",
      JSON.stringify({
        phase: "rest",
        paused: true,
        block: "main",
        exerciseIndex: 0,
        setIndex: 0,
        sideIndex: 0,
        sidesTotal: 1,
        sideSwitchRemainingSec: 0,
        spokenRep: 0,
        confirmedReps: 8,
        countdownValue: 3,
        restRemainingSec: 10,
        holdRemainingSec: 0,
        holdPerSideSec: 0,
        activeElapsedSec: 60,
        lastActiveTickAt: null,
        startedAt: "2026-12-17T16:00:00.000Z",
        sessionRecordId: "ws-live",
        queue: [{ block: "main", definition: { id: "ex-1", nameIt: "Squat" } }],
        logs: [],
        message: "test",
        announcedBlock: "main",
        interruptedForPain: false,
        prep: null,
        pendingRecord: null,
      }),
    );

    expect(readPendingActivities().some((p) => p.kind === "workout")).toBe(true);

    const result = discardAllIncompleteWorkouts();
    expect(result.hadLive).toBe(true);
    expect(result.removedIds.sort()).toEqual(["ws-live", "ws-partial"].sort());
    expect(readPendingActivities()).toHaveLength(0);
    expect(readWorkoutHistory().map((r) => r.id)).toEqual(["ws-done"]);
  });
});
