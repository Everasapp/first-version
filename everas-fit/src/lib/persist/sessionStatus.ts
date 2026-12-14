/** Shared activity completion status for calendar + program advancement. */

export type ActivityStatus = "in_progress" | "partial" | "completed";

/** Legacy records without status count as completed. */
export function resolveActivityStatus(
  status: ActivityStatus | undefined | null,
): ActivityStatus {
  return status ?? "completed";
}

/** Program / adherence: only fully completed sessions. */
export function countsTowardProgram(status: ActivityStatus | undefined | null): boolean {
  return resolveActivityStatus(status) === "completed";
}

/** Calendar: show anything that left a durable trace. */
export function showsOnCalendar(status: ActivityStatus | undefined | null): boolean {
  return true;
}
