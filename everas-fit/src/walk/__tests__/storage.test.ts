import { beforeEach, describe, expect, it } from "vitest";
import {
  appendWalkSession,
  clearLiveWalkSnapshot,
  readLiveWalkSnapshot,
  readWalkHistory,
  replaceWalkHistory,
  saveLiveWalkSnapshot,
} from "../storage";
import type { WalkSessionRecord } from "../types";

function sample(id: string): WalkSessionRecord {
  return {
    id,
    startedAt: "2026-12-14T09:00:00.000Z",
    endedAt: "2026-12-14T09:20:00.000Z",
    durationSec: 1200,
    steps: 2100,
    distanceMeters: 1500,
    distanceSource: "gps",
    caloriesKcal: 90,
    averageSpeedMps: 1.25,
    motionInterrupted: false,
    gpsUnavailable: false,
  };
}

describe("walk storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replaceWalkHistory([]);
    clearLiveWalkSnapshot();
  });

  it("upserts walks by id without duplicates", () => {
    appendWalkSession({ ...sample("w1"), steps: 100, status: "in_progress" });
    appendWalkSession({ ...sample("w1"), steps: 200, status: "completed" });
    appendWalkSession(sample("w2"));
    expect(readWalkHistory()).toHaveLength(2);
    expect(readWalkHistory().find((w) => w.id === "w1")?.steps).toBe(200);
    expect(readWalkHistory().find((w) => w.id === "w1")?.status).toBe("completed");
  });

  it("persists live snapshot and clears it on completed append", () => {
    saveLiveWalkSnapshot({
      id: "live-1",
      startedAt: "2026-12-14T09:00:00.000Z",
      updatedAt: Date.now(),
      elapsedActiveMs: 5000,
      steps: 40,
      distanceMeters: null,
      distanceSource: "unavailable",
      caloriesKcal: null,
      paused: false,
      motionInterrupted: false,
      gpsUnavailable: true,
      lastLat: null,
      lastLng: null,
    });
    expect(readLiveWalkSnapshot()?.id).toBe("live-1");
    appendWalkSession({ ...sample("w3"), status: "completed" });
    expect(readLiveWalkSnapshot()).toBeNull();
  });
});
