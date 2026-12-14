/** Local walk / pedometer session (independent from guided workouts). */

import type { ActivityStatus } from "@/src/lib/persist/sessionStatus";

export type WalkDistanceSource = "gps" | "estimated_stride" | "unavailable";

export type WalkPermissionState = "unknown" | "granted" | "denied" | "unsupported";

export type WalkSessionRecord = {
  id: string;
  startedAt: string;
  /** Set when finished (partial or completed); may equal startedAt while in_progress. */
  endedAt: string;
  /** Active walking time excluding pauses (seconds). */
  durationSec: number;
  steps: number;
  /** Meters. Null when neither GPS nor stride estimate is available. */
  distanceMeters: number | null;
  distanceSource: WalkDistanceSource;
  /** Estimated kcal; null if we cannot compute without inventing data. */
  caloriesKcal: number | null;
  /** m/s average over active time when distance is known. */
  averageSpeedMps: number | null;
  /** True when motion sampling was interrupted (background / denied mid-session). */
  motionInterrupted: boolean;
  /** True when GPS was requested but unavailable / denied. */
  gpsUnavailable: boolean;
  /**
   * in_progress = autosaved mid-session (browser may close).
   * partial = user ended early / Termina e salva.
   * completed = normal finish. Missing → treated as completed (legacy).
   */
  status?: ActivityStatus;
};

/** Crash-recovery snapshot while a walk is in progress. */
export type LiveWalkSnapshot = {
  id: string;
  startedAt: string;
  /** Epoch ms of last tick. */
  updatedAt: number;
  elapsedActiveMs: number;
  steps: number;
  distanceMeters: number | null;
  distanceSource: WalkDistanceSource;
  caloriesKcal: number | null;
  paused: boolean;
  motionInterrupted: boolean;
  gpsUnavailable: boolean;
  /** Last GPS point for distance continuity (not persisted in history). */
  lastLat: number | null;
  lastLng: number | null;
};

export type WalkPhase = "idle" | "permission" | "active" | "paused" | "summary";
