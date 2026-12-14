import type { UserProfile } from "./types";

export type ProfileEnrichmentGap =
  | "height"
  | "weight"
  | "session_duration"
  | "primary_goal";

/** Soft gaps for already-registered users — never force full re-onboarding. */
export function profileEnrichmentGaps(
  profile: UserProfile | null,
): ProfileEnrichmentGap[] {
  if (!profile) return [];
  const gaps: ProfileEnrichmentGap[] = [];
  if (profile.heightCm == null) gaps.push("height");
  if (profile.weightKg == null) gaps.push("weight");
  if (profile.preferredSessionMinutes == null) gaps.push("session_duration");
  if (!profile.primaryGoal && profile.goals.length > 1) gaps.push("primary_goal");
  return gaps;
}

export function needsProfileEnrichment(profile: UserProfile | null): boolean {
  return profileEnrichmentGaps(profile).length > 0;
}
