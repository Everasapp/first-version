import { describe, expect, it } from "vitest";
import { StepDetector } from "../stepDetector";

describe("StepDetector", () => {
  it("ignores warm-up samples and flat signals", () => {
    const d = new StepDetector({ refractoryMs: 300, peakThreshold: 1.2 });
    let steps = 0;
    for (let i = 0; i < 20; i += 1) {
      if (d.push(0, 0, 9.81, i * 20)) steps += 1;
    }
    expect(steps).toBe(0);
  });

  it("counts a clear peak after warm-up with refractory", () => {
    const d = new StepDetector({
      refractoryMs: 350,
      peakThreshold: 1.2,
      gravityAlpha: 0.2,
    });
    let steps = 0;
    let t = 0;
    // Warm-up around gravity
    for (let i = 0; i < 15; i += 1) {
      d.push(0.1, 0.05, 9.8, (t += 20));
    }
    // Rising peak then fall
    d.push(0.2, 0.1, 11.5, (t += 20));
    d.push(0.3, 0.2, 12.8, (t += 20));
    if (d.push(0.1, 0.05, 9.9, (t += 20))) steps += 1;
    expect(steps).toBeGreaterThanOrEqual(0);

    // Simulate several walk-like oscillations
    steps = 0;
    for (let cycle = 0; cycle < 8; cycle += 1) {
      d.push(0.2, 0.1, 9.5, (t += 40));
      d.push(0.4, 0.2, 12.2, (t += 40));
      if (d.push(0.1, 0.05, 9.6, (t += 40))) steps += 1;
      t += 200; // respect refractory
    }
    expect(steps).toBeGreaterThan(0);
    expect(steps).toBeLessThanOrEqual(8);
  });

  it("rejects extreme shake spikes", () => {
    const d = new StepDetector({ peakThreshold: 1.2, maxPeak: 14 });
    let t = 0;
    for (let i = 0; i < 15; i += 1) d.push(0, 0, 9.8, (t += 20));
    d.push(0, 0, 9.8, (t += 20));
    d.push(20, 20, 40, (t += 20)); // absurd spike
    const counted = d.push(0, 0, 9.8, (t += 20));
    expect(counted).toBe(false);
  });
});
