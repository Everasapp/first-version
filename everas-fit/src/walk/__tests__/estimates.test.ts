import { describe, expect, it } from "vitest";
import {
  averageSpeedMps,
  estimateCaloriesKcal,
  estimateDistanceFromSteps,
  strideMetersFromHeightCm,
} from "../estimates";
import { acceptGpsSegment, haversineMeters } from "../geoDistance";

describe("walk estimates", () => {
  it("estimates stride from height and distance from steps", () => {
    const stride = strideMetersFromHeightCm(165);
    expect(stride).toBeGreaterThan(0.6);
    expect(stride).toBeLessThan(0.8);
    const dist = estimateDistanceFromSteps(1000, stride);
    expect(dist?.source).toBe("estimated_stride");
    expect(dist!.meters).toBeGreaterThan(600);
  });

  it("does not invent calories without activity", () => {
    expect(
      estimateCaloriesKcal({
        steps: 0,
        distanceMeters: null,
        durationSec: 0,
      }),
    ).toBeNull();
  });

  it("computes average speed only with distance", () => {
    expect(averageSpeedMps(null, 60)).toBeNull();
    expect(averageSpeedMps(100, 50)).toBe(2);
  });
});

describe("geo distance", () => {
  it("haversine is ~0 for same point", () => {
    expect(haversineMeters(45.46, 9.19, 45.46, 9.19)).toBe(0);
  });

  it("rejects inaccurate or teleport GPS segments", () => {
    expect(
      acceptGpsSegment({ distanceMeters: 1, accuracyMeters: 10, elapsedMs: 1000 }),
    ).toBe(false);
    expect(
      acceptGpsSegment({
        distanceMeters: 25,
        accuracyMeters: 80,
        elapsedMs: 1000,
      }),
    ).toBe(false);
    expect(
      acceptGpsSegment({
        distanceMeters: 8,
        accuracyMeters: 20,
        elapsedMs: 2000,
      }),
    ).toBe(true);
  });
});
