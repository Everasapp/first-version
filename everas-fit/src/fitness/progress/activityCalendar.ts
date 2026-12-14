/**
 * Monthly activity calendar model — completed vs planned, workouts + walks.
 */

import type { WorkoutSessionRecord } from "../types";
import type { WalkSessionRecord } from "@/src/walk/types";
import type { DaySchedule } from "@/src/profile/types";
import {
  resolveActivityStatus,
  type ActivityStatus,
} from "@/src/lib/persist/sessionStatus";

export type ActivityDayMarkers = {
  /** ISO date YYYY-MM-DD */
  dateKey: string;
  dayOfMonth: number;
  inMonth: boolean;
  isToday: boolean;
  /** Planned rest from weekly schedule (not a completed activity). */
  plannedRest: boolean;
  /** Planned workout day from schedule. */
  plannedWorkout: boolean;
  workoutsCompleted: number;
  workoutsPartial: number;
  workoutsPending: number;
  walksCompleted: number;
  walksPartial: number;
  walksPending: number;
  /** Reserved — body metrics logged that day. */
  measurementsLogged: number;
  totalWalkSteps: number;
  totalWalkMeters: number | null;
  totalWorkoutMin: number;
};

export type MonthSummary = {
  workoutsCompleted: number;
  walksCompleted: number;
  totalSteps: number;
  totalKm: number;
  totalActivityMin: number;
};

function dateKeyFromDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseDay(iso: string): string {
  return iso.slice(0, 10);
}

/** Monday=0 … Sunday=6 */
export function mondayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  today = new Date(),
): { dateKey: string; dayOfMonth: number; inMonth: boolean; isToday: boolean }[] {
  const first = new Date(year, monthIndex, 1);
  const startPad = mondayIndex(first);
  const cells: {
    dateKey: string;
    dayOfMonth: number;
    inMonth: boolean;
    isToday: boolean;
  }[] = [];
  const todayKey = dateKeyFromDate(today);

  const start = new Date(year, monthIndex, 1 - startPad);
  for (let i = 0; i < 42; i += 1) {
    const cell = new Date(start);
    cell.setDate(start.getDate() + i);
    const key = dateKeyFromDate(cell);
    cells.push({
      dateKey: key,
      dayOfMonth: cell.getDate(),
      inMonth: cell.getMonth() === monthIndex,
      isToday: key === todayKey,
    });
  }
  return cells;
}

function countByStatus(statuses: ActivityStatus[]) {
  return {
    completed: statuses.filter((s) => s === "completed").length,
    partial: statuses.filter((s) => s === "partial").length,
    pending: statuses.filter((s) => s === "in_progress").length,
  };
}

export function buildActivityMonth(input: {
  year: number;
  monthIndex: number;
  history: WorkoutSessionRecord[];
  walks: WalkSessionRecord[];
  schedule: DaySchedule[];
  today?: Date;
  /** Optional map dateKey → measurement count */
  measurementsByDay?: Record<string, number>;
}): { days: ActivityDayMarkers[]; summary: MonthSummary } {
  const today = input.today ?? new Date();
  const grid = buildMonthGrid(input.year, input.monthIndex, today);

  const scheduleByDow = new Map<number, DaySchedule>();
  for (const slot of input.schedule) {
    scheduleByDow.set(slot.dayOfWeek, slot);
  }

  const workoutsByDay = new Map<string, WorkoutSessionRecord[]>();
  for (const session of input.history) {
    // Show all durable traces; skip empty stubs.
    if (
      session.status === "in_progress" &&
      session.completionPercent <= 0 &&
      session.exercises.every((e) => e.completedSets === 0)
    ) {
      continue;
    }
    const key = parseDay(session.startedAt);
    const list = workoutsByDay.get(key) ?? [];
    list.push(session);
    workoutsByDay.set(key, list);
  }

  const walksByDay = new Map<string, WalkSessionRecord[]>();
  for (const walk of input.walks) {
    if (walk.durationSec < 5 && walk.steps < 1 && walk.status !== "in_progress") continue;
    const key = parseDay(walk.startedAt);
    const list = walksByDay.get(key) ?? [];
    list.push(walk);
    walksByDay.set(key, list);
  }

  const days: ActivityDayMarkers[] = grid.map((cell) => {
    const dow = mondayIndex(new Date(cell.dateKey + "T12:00:00"));
    const slot = scheduleByDow.get(dow);
    const sessionsOnDay = slot?.sessionsOnDay ?? 0;
    const workouts = workoutsByDay.get(cell.dateKey) ?? [];
    const walks = walksByDay.get(cell.dateKey) ?? [];
    const wStatus = countByStatus(workouts.map((w) => resolveActivityStatus(w.status)));
    const walkStatus = countByStatus(walks.map((w) => resolveActivityStatus(w.status)));
    const walkSteps = walks.reduce((s, w) => s + w.steps, 0);
    const walkMeters = walks.reduce((s, w) => s + (w.distanceMeters ?? 0), 0);
    const hasWalkMeters = walks.some((w) => w.distanceMeters != null);
    const workoutMin = Math.round(
      workouts.reduce((s, w) => s + w.durationSec, 0) / 60,
    );

    return {
      dateKey: cell.dateKey,
      dayOfMonth: cell.dayOfMonth,
      inMonth: cell.inMonth,
      isToday: cell.isToday,
      plannedRest: cell.inMonth && sessionsOnDay === 0,
      plannedWorkout: cell.inMonth && sessionsOnDay > 0,
      workoutsCompleted: wStatus.completed,
      workoutsPartial: wStatus.partial,
      workoutsPending: wStatus.pending,
      walksCompleted: walkStatus.completed,
      walksPartial: walkStatus.partial,
      walksPending: walkStatus.pending,
      measurementsLogged: input.measurementsByDay?.[cell.dateKey] ?? 0,
      totalWalkSteps: walkSteps,
      totalWalkMeters: hasWalkMeters ? walkMeters : null,
      totalWorkoutMin: workoutMin,
    };
  });

  const inMonthDays = days.filter((d) => d.inMonth);
  const totalSteps = inMonthDays.reduce((s, d) => s + d.totalWalkSteps, 0);
  const totalMeters = inMonthDays.reduce((s, d) => s + (d.totalWalkMeters ?? 0), 0);
  const workoutMin = inMonthDays.reduce((s, d) => s + d.totalWorkoutMin, 0);
  const walkMin = input.walks
    .filter((w) => {
      const d = new Date(w.startedAt);
      return d.getFullYear() === input.year && d.getMonth() === input.monthIndex;
    })
    .reduce((s, w) => s + Math.round(w.durationSec / 60), 0);

  return {
    days,
    summary: {
      workoutsCompleted: inMonthDays.reduce((s, d) => s + d.workoutsCompleted, 0),
      walksCompleted: inMonthDays.reduce((s, d) => s + d.walksCompleted, 0),
      totalSteps,
      totalKm: Math.round((totalMeters / 1000) * 100) / 100,
      totalActivityMin: workoutMin + walkMin,
    },
  };
}

export type DayDetail = {
  dateKey: string;
  workouts: Array<{
    id: string;
    name: string;
    durationMin: number;
    exercisesCompleted: number;
    exercisesTotal: number;
    kind: string;
    status: ActivityStatus;
  }>;
  walks: Array<{
    id: string;
    durationMin: number;
    steps: number;
    distanceMeters: number | null;
    distanceSource: WalkSessionRecord["distanceSource"];
    caloriesKcal: number | null;
    averageSpeedMps: number | null;
    status: ActivityStatus;
  }>;
  measurements: Array<{ label: string; value: string }>;
};

export function buildDayDetail(input: {
  dateKey: string;
  history: WorkoutSessionRecord[];
  walks: WalkSessionRecord[];
  measurements?: Array<{ label: string; value: string }>;
}): DayDetail {
  const workouts = input.history
    .filter((s) => parseDay(s.startedAt) === input.dateKey)
    .map((s) => ({
      id: s.id,
      name: s.sessionName ?? "Allenamento",
      durationMin: Math.round(s.durationSec / 60),
      exercisesCompleted: s.exercises.filter((e) => !e.skipped && e.completedSets > 0)
        .length,
      exercisesTotal: s.exercises.length,
      kind: s.sessionKind ?? "primary",
      status: resolveActivityStatus(s.status),
    }));

  const walks = input.walks
    .filter((w) => parseDay(w.startedAt) === input.dateKey)
    .map((w) => ({
      id: w.id,
      durationMin: Math.max(1, Math.round(w.durationSec / 60)),
      steps: w.steps,
      distanceMeters: w.distanceMeters,
      distanceSource: w.distanceSource,
      caloriesKcal: w.caloriesKcal,
      averageSpeedMps: w.averageSpeedMps,
      status: resolveActivityStatus(w.status),
    }));

  return {
    dateKey: input.dateKey,
    workouts,
    walks,
    measurements: input.measurements ?? [],
  };
}

export const MONTH_LABELS_IT = [
  "Gennaio",
  "Febbraio",
  "Marzo",
  "Aprile",
  "Maggio",
  "Giugno",
  "Luglio",
  "Agosto",
  "Settembre",
  "Ottobre",
  "Novembre",
  "Dicembre",
] as const;

export function statusLabelIt(status: ActivityStatus): string {
  if (status === "in_progress") return "In sospeso";
  if (status === "partial") return "Parziale";
  return "Completata";
}
