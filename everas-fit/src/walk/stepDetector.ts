/**
 * DeviceMotion step detector with gravity removal, peak crossing,
 * refractory period, and shake rejection — reduces duplicate / false steps.
 */

export type StepDetectorOptions = {
  /** Min ms between accepted steps. */
  refractoryMs?: number;
  /** Peak magnitude (m/s² after gravity removal) to count a step. */
  peakThreshold?: number;
  /** Ignore spikes above this (phone shake / drop). */
  maxPeak?: number;
  /** Low-pass alpha for gravity estimate (0–1). */
  gravityAlpha?: number;
};

export class StepDetector {
  private refractoryMs: number;
  private peakThreshold: number;
  private maxPeak: number;
  private gravityAlpha: number;
  private gx = 0;
  private gy = 0;
  private gz = 9.81;
  private primed = false;
  private lastMag = 0;
  private rising = false;
  private lastStepAt = 0;
  private sampleCount = 0;

  constructor(options: StepDetectorOptions = {}) {
    this.refractoryMs = options.refractoryMs ?? 380;
    this.peakThreshold = options.peakThreshold ?? 1.35;
    this.maxPeak = options.maxPeak ?? 14;
    this.gravityAlpha = options.gravityAlpha ?? 0.12;
  }

  reset() {
    this.gx = 0;
    this.gy = 0;
    this.gz = 9.81;
    this.primed = false;
    this.lastMag = 0;
    this.rising = false;
    this.lastStepAt = 0;
    this.sampleCount = 0;
  }

  /**
   * Feed accelerationIncludingGravity sample.
   * Returns true when a new step is detected.
   */
  push(ax: number, ay: number, az: number, timestampMs: number): boolean {
    if (!Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(az)) {
      return false;
    }

    if (!this.primed) {
      this.gx = ax;
      this.gy = ay;
      this.gz = az;
      this.primed = true;
      this.lastMag = 0;
      return false;
    }

    const a = this.gravityAlpha;
    this.gx = a * ax + (1 - a) * this.gx;
    this.gy = a * ay + (1 - a) * this.gy;
    this.gz = a * az + (1 - a) * this.gz;

    const lx = ax - this.gx;
    const ly = ay - this.gy;
    const lz = az - this.gz;
    const mag = Math.sqrt(lx * lx + ly * ly + lz * lz);

    this.sampleCount += 1;
    // Warm-up: ignore first samples while gravity filter settles
    if (this.sampleCount < 12) {
      this.lastMag = mag;
      return false;
    }

    let stepped = false;

    if (!this.rising && mag > this.lastMag) {
      this.rising = true;
    }

    if (this.rising && mag < this.lastMag) {
      // Peak just passed
      const peak = this.lastMag;
      this.rising = false;
      if (
        peak >= this.peakThreshold &&
        peak <= this.maxPeak &&
        timestampMs - this.lastStepAt >= this.refractoryMs
      ) {
        this.lastStepAt = timestampMs;
        stepped = true;
      }
    }

    this.lastMag = mag;
    return stepped;
  }
}

export type MotionPermissionResult = "granted" | "denied" | "unsupported";

/** iOS 13+ requires explicit permission for DeviceMotion. */
export async function requestMotionPermission(): Promise<MotionPermissionResult> {
  if (typeof window === "undefined") return "unsupported";
  const DEM = window.DeviceMotionEvent as
    | (typeof DeviceMotionEvent & {
        requestPermission?: () => Promise<"granted" | "denied">;
      })
    | undefined;

  if (!DEM) return "unsupported";

  if (typeof DEM.requestPermission === "function") {
    try {
      const result = await DEM.requestPermission();
      return result === "granted" ? "granted" : "denied";
    } catch {
      return "denied";
    }
  }

  // Non-iOS: permission not required; capability checked on first event.
  return "granted";
}

export function motionApiSupported(): boolean {
  return typeof window !== "undefined" && typeof window.DeviceMotionEvent !== "undefined";
}
