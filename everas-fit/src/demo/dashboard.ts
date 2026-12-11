/**
 * Invented demo fixtures for Phase 1 UI only.
 * Calendar highlight, today's program and Evera message share one computed state.
 */

import { EVERA } from "@/src/content/evera";

export type WeekDayStatus = "done" | "today" | "upcoming" | "rest" | "missed";

export type DemoDashboard = {
  mode: "demo" | "live";
  userFirstName: string;
  motivationalMessage: string;
  goalLabel: string;
  programWeeksTotal: number;
  programWeekCurrent: number;
  programCompletionPercent: number;
  level: "Beginner" | "Intermediate" | "Advanced";
  /** Monday-first index of the real calendar day (0=lun … 6=dom). */
  todayIndex: number;
  weekDays: Array<{
    key: string;
    label: string;
    status: WeekDayStatus;
    kind: "workout" | "rest";
    sessionsOnDay?: 0 | 1 | 2;
    /** Per-slot completion when two sessions are planned. */
    primaryDone?: boolean;
    secondaryDone?: boolean;
  }>;
  today: {
    kind: "workout" | "rest";
    title: string;
    scheduledTime: string;
    secondaryTime?: string | null;
    sessionsOnDay?: 0 | 1 | 2;
    plannedDurationMin: number;
    muscleGroups: string[];
    optionalLightActivity?: string;
    secondaryTitle?: string | null;
    primaryDone?: boolean;
    secondaryDone?: boolean;
  };
  progressSummary: {
    workoutsCompleted: number;
    workoutsPlannedToDate: number;
    adherencePercent: number;
    totalMinutes?: number;
    weekCompleted?: number;
    weekGoal?: number;
  };
  measurementReminder: {
    dueInDays: number;
    label: string;
  } | null;
  sampleTrend: Array<{ label: string; value: number }>;
  nextSessionLabel?: string;
  /** 1-based index in the 7-session Beginner cycle. */
  cycleSessionNumber?: number;
  cycleSessionsTotal?: number;
};

const WEEK_META = [
  { key: "lun", label: "L" },
  { key: "mar", label: "M" },
  { key: "mer", label: "M" },
  { key: "gio", label: "G" },
  { key: "ven", label: "V" },
  { key: "sab", label: "S" },
  { key: "dom", label: "D" },
] as const;

/** Demo weekly plan: Mon/Tue/Thu/Fri workout — Wed/Sat/Sun rest. */
const WEEK_PLAN: Array<"workout" | "rest"> = [
  "workout",
  "workout",
  "rest",
  "workout",
  "workout",
  "rest",
  "rest",
];

export function mondayFirstIndex(date = new Date()) {
  const jsDay = date.getDay(); // 0=Sun … 6=Sat
  return jsDay === 0 ? 6 : jsDay - 1;
}

function workoutToday() {
  return {
    kind: "workout" as const,
    title: "Total Body",
    scheduledTime: "18:30",
    plannedDurationMin: 30,
    muscleGroups: ["Gambe", "Core", "Spalle"],
  };
}

function restToday() {
  return {
    kind: "rest" as const,
    title: "Recupero attivo",
    scheduledTime: "-",
    plannedDurationMin: 15,
    muscleGroups: ["Mobilità"],
    optionalLightActivity:
      "Camminata leggera o stretching facoltativo (10-15 min). Niente carico intenso.",
  };
}

/**
 * Builds one coherent dashboard snapshot from the real date.
 * Optional `forceKind` only changes today's program/message; the calendar
 * still highlights the actual weekday.
 */
export function buildDemoDashboard(
  date = new Date(),
  forceKind?: "workout" | "rest",
): DemoDashboard {
  const todayIndex = mondayFirstIndex(date);
  const plannedKind = WEEK_PLAN[todayIndex];
  const todayKind = forceKind ?? plannedKind;

  const weekDays = WEEK_META.map((day, index) => {
    const kind = WEEK_PLAN[index];
    let status: WeekDayStatus;
    if (index === todayIndex) {
      status = "today";
    } else if (index < todayIndex) {
      status = kind === "rest" ? "rest" : "done";
    } else {
      status = kind === "rest" ? "rest" : "upcoming";
    }
    return { ...day, kind, status };
  });

  return {
    mode: "demo",
    userFirstName: "Giulia",
    motivationalMessage:
      todayKind === "rest" ? EVERA.restDayMessage : EVERA.workoutDayMessage,
    goalLabel: "Forma e benessere",
    programWeeksTotal: 12,
    programWeekCurrent: 3,
    programCompletionPercent: 22,
    level: "Beginner",
    todayIndex,
    weekDays,
    today: todayKind === "rest" ? restToday() : workoutToday(),
    progressSummary: {
      workoutsCompleted: 5,
      workoutsPlannedToDate: 6,
      adherencePercent: 83,
    },
    measurementReminder: {
      dueInDays: 9,
      label: "Aggiorna peso e circonferenze",
    },
    sampleTrend: [
      { label: "S1", value: 1 },
      { label: "S2", value: 3 },
      { label: "S3", value: 5 },
    ],
  };
}
