export const EVERA_RATE_PRESETS = {
  slow: 0.75,
  normal: 0.85,
  fast: 1.0,
} as const;

export type EveraRatePreset = keyof typeof EVERA_RATE_PRESETS;

export function rateToPreset(rate: number): EveraRatePreset {
  if (rate <= 0.8) return "slow";
  if (rate >= 0.95) return "fast";
  return "normal";
}

export function nearestRatePreset(rate: number): number {
  const presets = Object.values(EVERA_RATE_PRESETS) as number[];
  let best: number = EVERA_RATE_PRESETS.normal;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const value of presets) {
    const dist = Math.abs(value - rate);
    if (dist < bestDist) {
      best = value;
      bestDist = dist;
    }
  }
  return best;
}
