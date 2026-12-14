/** Official production origin for EverasFit (custom domain). */
export const OFFICIAL_ORIGIN = "https://fit.everas.it";

/** Legacy workers.dev host — redirected to OFFICIAL_ORIGIN when enabled. */
export const LEGACY_HOST = "everas-fit.m-canalis.workers.dev";

export function officialUrl(path = "/"): string {
  if (!path.startsWith("/")) return `${OFFICIAL_ORIGIN}/${path}`;
  return `${OFFICIAL_ORIGIN}${path}`;
}
