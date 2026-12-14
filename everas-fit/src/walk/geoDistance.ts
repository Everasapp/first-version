/** Haversine distance in meters between two WGS84 points. */

const EARTH_RADIUS_M = 6371000;

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Accept a GPS segment only when accuracy is usable and movement is plausible
 * (filters GPS jitter / teleport).
 */
export function acceptGpsSegment(input: {
  distanceMeters: number;
  accuracyMeters: number | null;
  elapsedMs: number;
}): boolean {
  const { distanceMeters, accuracyMeters, elapsedMs } = input;
  if (distanceMeters < 2.5) return false;
  if (accuracyMeters != null && accuracyMeters > 45) return false;
  if (elapsedMs > 0) {
    const speed = distanceMeters / (elapsedMs / 1000);
    // Reject > ~4.5 m/s (~16 km/h) as non-walking teleport / car
    if (speed > 4.5) return false;
  }
  // Cap single segment to avoid jumps
  if (distanceMeters > 40) return false;
  return true;
}
