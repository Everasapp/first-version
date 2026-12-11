import type { FitnessLevel, LevelSessionCursor, UserProfile } from "@/src/profile/types";
import type { RotationAdvanceReason } from "./types";

export const SESSIONS_PER_LEVEL = 7;

export function clampSessionIndex(index: number): number {
  const normalized = ((index % SESSIONS_PER_LEVEL) + SESSIONS_PER_LEVEL) % SESSIONS_PER_LEVEL;
  return normalized;
}

export function getNextSessionIndex(
  cursor: LevelSessionCursor,
  level: FitnessLevel,
): number {
  return clampSessionIndex(cursor[level] ?? 0);
}

/**
 * Advance the level cursor after a real completion / voluntary skip / archive.
 * Does not advance on date changes or abandoned drafts without an explicit reason.
 */
export function advanceSessionCursor(
  cursor: LevelSessionCursor,
  level: FitnessLevel,
  reason: RotationAdvanceReason,
): LevelSessionCursor {
  void reason;
  const current = getNextSessionIndex(cursor, level);
  return {
    ...cursor,
    [level]: clampSessionIndex(current + 1),
  };
}

export function peekSessionSequence(
  startIndex: number,
  count: number,
): number[] {
  const sequence: number[] = [];
  let index = clampSessionIndex(startIndex);
  for (let i = 0; i < count; i += 1) {
    sequence.push(index);
    index = clampSessionIndex(index + 1);
  }
  return sequence;
}

/** Weekly preview from the current cursor (does not mutate). */
export function previewWeekSessionIndexes(
  profile: UserProfile,
  workoutsThisWeek: number,
): number[] {
  const start = getNextSessionIndex(profile.nextSessionIndexByLevel, profile.level);
  return peekSessionSequence(start, Math.max(0, workoutsThisWeek));
}
