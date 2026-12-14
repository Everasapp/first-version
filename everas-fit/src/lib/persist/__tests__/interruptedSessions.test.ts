import { beforeEach, describe, expect, it } from "vitest";
import {
  finishPendingWalk,
  readPendingActivities,
} from "../interruptedSessions";
import {
  clearLiveWalkSnapshot,
  replaceWalkHistory,
  saveLiveWalkSnapshot,
  readWalkHistory,
} from "@/src/walk/storage";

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
