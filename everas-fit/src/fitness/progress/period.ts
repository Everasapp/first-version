import { mondayFirstIndex } from "@/src/demo/dashboard";

export type ProgressPeriod = "week" | "month" | "total";

export type DateRange = {
  start: Date;
  end: Date;
  /** Inclusive end clipped to "now" for planned-session counting. */
  asOf: Date;
};

function startOfLocalDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfLocalDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function startOfWeekMonday(date: Date): Date {
  const copy = startOfLocalDay(date);
  const day = mondayFirstIndex(copy);
  copy.setDate(copy.getDate() - day);
  return copy;
}

export function resolvePeriodRange(
  period: ProgressPeriod,
  now = new Date(),
): DateRange {
  const asOf = now;
  if (period === "week") {
    const start = startOfWeekMonday(now);
    return { start, end: endOfLocalDay(now), asOf };
  }
  if (period === "month") {
    const start = startOfLocalDay(new Date(now.getFullYear(), now.getMonth(), 1));
    return { start, end: endOfLocalDay(now), asOf };
  }
  // total — from a far past bound; callers still clip planned days to asOf
  const start = new Date(2020, 0, 1);
  return { start, end: endOfLocalDay(now), asOf };
}

export function isInRange(iso: string, range: DateRange): boolean {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return false;
  return t >= range.start.getTime() && t <= range.end.getTime();
}

export function eachDayInclusive(from: Date, to: Date): Date[] {
  const days: Date[] = [];
  const cursor = startOfLocalDay(from);
  const last = startOfLocalDay(to);
  while (cursor.getTime() <= last.getTime()) {
    days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}
