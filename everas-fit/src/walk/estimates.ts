/**
 * Client-side walk estimates. Never invent sensor readings —
 * only derive calories / stride distance from known inputs.
 */

/** Default adult stride when height is unknown (meters). Mark as estimate in UI. */
export const DEFAULT_STRIDE_METERS = 0.74;

/** Rough kcal per step when body mass is unknown (conservative). */
const KCAL_PER_STEP_FALLBACK = 0.04;

/**
 * Stride from height (cm). Returns null if height missing/invalid.
 * Formula ~0.415 × height for walking.
 */
export function strideMetersFromHeightCm(heightCm: number | null | undefined): number | null {
  if (heightCm == null || !Number.isFinite(heightCm) || heightCm < 120 || heightCm > 230) {
    return null;
  }
  return Math.round(heightCm * 0.415) / 100;
}

export function estimateDistanceFromSteps(
  steps: number,
  strideMeters: number | null,
): { meters: number; source: "estimated_stride" } | null {
  if (steps <= 0) return null;
  const stride = strideMeters ?? DEFAULT_STRIDE_METERS;
  return { meters: Math.round(steps * stride * 10) / 10, source: "estimated_stride" };
}

/**
 * Calories: prefer MET walking when weight known; else steps × constant.
 * Returns null only when there is no basis (0 steps and 0 distance).
 */
export function estimateCaloriesKcal(input: {
  steps: number;
  distanceMeters: number | null;
  durationSec: number;
  weightKg?: number | null;
}): number | null {
  const { steps, distanceMeters, durationSec, weightKg } = input;
  if (steps <= 0 && (distanceMeters == null || distanceMeters <= 0)) return null;

  if (weightKg != null && weightKg >= 35 && weightKg <= 200 && durationSec > 0) {
    // Walking MET ≈ 3.5 at moderate pace
    const hours = durationSec / 3600;
    const met = 3.5;
    return Math.round(met * weightKg * hours * 10) / 10;
  }

  if (steps > 0) {
    return Math.round(steps * KCAL_PER_STEP_FALLBACK * 10) / 10;
  }

  if (distanceMeters != null && distanceMeters > 0) {
    // ~0.05 kcal per meter as coarse fallback without mass
    return Math.round(distanceMeters * 0.05 * 10) / 10;
  }

  return null;
}

export function averageSpeedMps(
  distanceMeters: number | null,
  durationSec: number,
): number | null {
  if (distanceMeters == null || distanceMeters <= 0 || durationSec <= 0) return null;
  return Math.round((distanceMeters / durationSec) * 100) / 100;
}

export function formatDistanceKm(meters: number | null): string {
  if (meters == null) return "—";
  return `${(meters / 1000).toFixed(meters >= 1000 ? 2 : 2)} km`;
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function formatSpeedKmh(mps: number | null): string {
  if (mps == null) return "—";
  return `${(mps * 3.6).toFixed(1)} km/h`;
}
