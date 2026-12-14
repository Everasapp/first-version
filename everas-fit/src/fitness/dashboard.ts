import { mondayFirstIndex, type DemoDashboard, type WeekDayStatus } from "@/src/demo/dashboard";
import { goalLabels, levelLabel } from "@/src/profile/labels";
import {
  countWeeklySessions,
  expandWeekSchedule,
} from "@/src/profile/schedule";
import type { UserProfile } from "@/src/profile/types";
import {
  adaptationContextFromProfile,
  describeCycleProgress,
  planUpcomingWorkouts,
  resolveTrainingSession,
  getSessionTemplateForLevel,
} from "./engine";
import { getNextSessionIndex } from "./engine/rotation";
import { TOTAL_BODY_BEGINNER } from "./programs/total-body-beginner";
import { programWeekNumber } from "./progression";
import { latestFeedback } from "./storage";
import type { UserProgramSettings, WorkoutSessionRecord } from "./types";

const WEEK_META = [
  { key: "lun", label: "L" },
  { key: "mar", label: "M" },
  { key: "mer", label: "M" },
  { key: "gio", label: "G" },
  { key: "ven", label: "V" },
  { key: "sab", label: "S" },
  { key: "dom", label: "D" },
] as const;

function dateKey(iso: string) {
  return iso.slice(0, 10);
}

function startOfWeekMonday(date: Date) {
  const copy = new Date(date);
  const day = mondayFirstIndex(copy);
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - day);
  return copy;
}

function mapLevelLabel(
  level: UserProfile["level"] | undefined,
): DemoDashboard["level"] {
  if (level === "intermediate") return "Intermediate";
  if (level === "advanced") return "Advanced";
  return "Beginner";
}

function muscleLabels(muscles: string[]): string[] {
  return muscles.map((muscle) => {
    if (muscle === "gambe") return "Gambe";
    if (muscle === "glutei") return "Glutei";
    if (muscle === "petto") return "Petto";
    if (muscle === "schiena") return "Schiena";
    if (muscle === "spalle") return "Spalle";
    if (muscle === "bicipiti") return "Braccia";
    if (muscle === "core") return "Core";
    if (muscle === "polpacci") return "Polpacci";
    if (muscle === "mobilita") return "Mobilità";
    return muscle;
  });
}

function countCompletionsOnDate(
  history: WorkoutSessionRecord[],
  key: string,
  kind?: "primary" | "secondary_mobility",
) {
  return history.filter((session) => {
    // Partial / in-progress never count toward the personalized program.
    if (session.status === "partial" || session.status === "in_progress") return false;
    if (session.completionPercent < 50) return false;
    if (dateKey(session.startedAt) !== key) return false;
    if (!kind) return true;
    return (session.sessionKind ?? "primary") === kind;
  }).length;
}

/** Overlay real local history (+ optional profile) onto the dashboard skeleton. */
export function buildFitnessDashboard(
  settings: UserProgramSettings,
  history: WorkoutSessionRecord[],
  date = new Date(),
  profile: UserProfile | null = null,
): DemoDashboard {
  const todayIndex = mondayFirstIndex(date);
  const weekStart = startOfWeekMonday(date);
  const week = Math.min(
    TOTAL_BODY_BEGINNER.weeksTotal,
    programWeekNumber(settings.startDate, date),
  );

  const completedSessions = history.filter(
    (session) =>
      session.status !== "partial" &&
      session.status !== "in_progress" &&
      session.completionPercent >= 50,
  );
  const totalMinutes = Math.round(
    completedSessions.reduce((sum, session) => sum + session.durationSec, 0) / 60,
  );

  const weekSchedule = profile ? expandWeekSchedule(profile.schedule) : null;

  const plannedWeekdays =
    weekSchedule != null
      ? new Set(
          weekSchedule
            .filter((slot) => slot.sessionsOnDay > 0)
            .map((slot) => slot.dayOfWeek),
        )
      : new Set(settings.weekdays);

  const todaySlot = weekSchedule?.find((slot) => slot.dayOfWeek === todayIndex);
  const todayTime = todaySlot?.preferredTime ?? settings.scheduledTime;
  const todaySessionsOnDay =
    todaySlot?.sessionsOnDay ??
    (plannedWeekdays.has(todayIndex as 0 | 1 | 2 | 3 | 4 | 5 | 6) ? 1 : 0);

  const weekDays = WEEK_META.map((day, index) => {
    const slot = weekSchedule?.find((s) => s.dayOfWeek === index);
    const sessionsOnDay = slot
      ? slot.sessionsOnDay
      : plannedWeekdays.has(index as 0 | 1 | 2 | 3 | 4 | 5 | 6)
        ? 1
        : 0;
    const planned = sessionsOnDay > 0 ? ("workout" as const) : ("rest" as const);
    const cell = new Date(weekStart);
    cell.setDate(weekStart.getDate() + index);
    const key = dateKey(cell.toISOString());
    const primaryDone = countCompletionsOnDate(history, key, "primary") > 0;
    const secondaryDone =
      countCompletionsOnDate(history, key, "secondary_mobility") > 0;
    const requiredDone =
      sessionsOnDay === 2
        ? (primaryDone ? 1 : 0) + (secondaryDone ? 1 : 0)
        : primaryDone || countCompletionsOnDate(history, key) > 0
          ? 1
          : 0;
    const fullyDone =
      sessionsOnDay === 0
        ? false
        : sessionsOnDay === 2
          ? primaryDone && secondaryDone
          : requiredDone >= 1;
    let status: WeekDayStatus;
    if (index === todayIndex) status = "today";
    else if (planned === "rest") status = "rest";
    else if (index < todayIndex) status = fullyDone ? "done" : "missed";
    else status = "upcoming";
    return {
      ...day,
      kind: planned,
      status,
      sessionsOnDay: sessionsOnDay as 0 | 1 | 2,
      primaryDone,
      secondaryDone,
    };
  });

  const todayKind = todaySessionsOnDay > 0 ? ("workout" as const) : ("rest" as const);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);
  const weekCompleted = completedSessions.filter((session) => {
    const t = Date.parse(session.startedAt);
    return t >= weekStart.getTime() && t < weekEnd.getTime();
  }).length;

  const weekGoal =
    profile != null
      ? countWeeklySessions(weekSchedule ?? profile.schedule)
      : settings.sessionsPerWeek;

  const adherence =
    weekGoal === 0
      ? 0
      : Math.min(100, Math.round((weekCompleted / Math.max(weekGoal, 1)) * 100));

  const trend =
    history.length > 0
      ? [...history]
          .reverse()
          .slice(-6)
          .map((session, index) => ({
            label: `S${index + 1}`,
            value: session.exercises.filter((item) => !item.skipped && item.completedSets > 0)
              .length,
          }))
      : [
          { label: "S1", value: 0 },
          { label: "S2", value: 0 },
          { label: "S3", value: 0 },
        ];

  const firstName = profile?.name.trim() || "amica";
  const goalsText = profile ? goalLabels(profile.goals).slice(0, 2).join(" e ") : null;

  let workoutTitle = TOTAL_BODY_BEGINNER.nameIt;
  let plannedDurationMin = TOTAL_BODY_BEGINNER.estimatedMinutes;
  let muscleGroups = ["Gambe", "Core", "Spalle", "Schiena"];
  let motivationalMessage =
    todayKind === "rest"
      ? `${firstName}, oggi è un giorno di recupero. Se ti senti bene, una camminata leggera va benissimo.`
      : goalsText
        ? `${firstName}, oggi lavoriamo sul tuo piano per ${goalsText}. Io ti guido senza fretta.`
        : `${firstName}, oggi tocca il tuo allenamento guidato. Io ti guido passo dopo passo, senza fretta.`;
  let goalLabel = goalsText
    ? `${TOTAL_BODY_BEGINNER.nameIt} · ${goalsText}`
    : TOTAL_BODY_BEGINNER.nameIt;
  let nextSessionLabel = workoutTitle;
  let secondaryTitle: string | null = null;
  let cycleSessionNumber: number | undefined;
  let cycleSessionsTotal: number | undefined;

  if (profile) {
    const cycle = describeCycleProgress(profile);
    cycleSessionNumber = cycle.sessionNumber;
    cycleSessionsTotal = 7;
    const weekPlan = planUpcomingWorkouts(profile);
    const todayPlan = weekPlan[0];
    const template =
      todayPlan?.kind === "recovery_overlay"
        ? todayPlan.template
        : getSessionTemplateForLevel(
            profile.level,
            getNextSessionIndex(profile.nextSessionIndexByLevel, profile.level),
          );
    const resolved = resolveTrainingSession(
      template,
      adaptationContextFromProfile(profile, {
        recentFeedback: latestFeedback(),
        sessionsCompletedAtLevel: completedSessions.length,
      }),
    );

    const todayKey = dateKey(date.toISOString());
    const primaryDone = countCompletionsOnDate(history, todayKey, "primary") > 0;
    const secondaryDone =
      countCompletionsOnDate(history, todayKey, "secondary_mobility") > 0;

    workoutTitle =
      todayPlan?.kind === "recovery_overlay"
        ? todayPlan.template.nameIt
        : `${resolved.template.nameIt} · Sessione ${cycle.sessionNumber}/7`;
    nextSessionLabel = `${cycle.nameIt} (${cycle.sessionNumber}/7)`;
    plannedDurationMin = resolved.estimatedDurationMin;
    muscleGroups = muscleLabels(resolved.template.primaryMuscles).slice(0, 5);
    goalLabel = goalsText
      ? `${resolved.template.nameIt} · ${goalsText}`
      : resolved.template.nameIt;

    if (todaySessionsOnDay === 2) {
      secondaryTitle = secondaryDone
        ? "Sessione leggera · completata"
        : primaryDone
          ? "Sessione leggera · mobilità (pronta)"
          : "Sessione leggera · mobilità (dopo la principale)";
    }

    const suggestion = resolved.adjustments.notes[0];
    motivationalMessage =
      todayKind === "rest"
        ? `${firstName}, oggi è recupero. La prossima in ciclo è ${cycle.nameIt} (${cycle.sessionNumber}/7).`
        : todayPlan?.kind === "recovery_overlay"
          ? `${firstName}, oggi propongo un recupero attivo per i muscoli: il ciclo resta su ${cycle.nameIt}. ${todayPlan.reasonIt}`
          : primaryDone && todaySessionsOnDay === 2 && !secondaryDone
            ? `${firstName}, la sessione principale è fatta. Resta la sessione leggera di mobilità (ciclo invariato).`
            : `${firstName}, oggi ${resolved.template.nameIt} (${cycle.sessionNumber}/7, ~${resolved.estimatedDurationMin} min). ${suggestion ?? "Io ti guido senza fretta."}`;
  }

  const todayKey = dateKey(date.toISOString());
  const todayPrimaryDone = countCompletionsOnDate(history, todayKey, "primary") > 0;
  const todaySecondaryDone =
    countCompletionsOnDate(history, todayKey, "secondary_mobility") > 0;

  const programCompletionPercent =
    profile != null
      ? Math.min(100, Math.round((weekCompleted / Math.max(weekGoal, 1)) * 100))
      : Math.round((week / TOTAL_BODY_BEGINNER.weeksTotal) * 100);

  return {
    mode: profile ? "live" : "demo",
    userFirstName: firstName,
    motivationalMessage,
    goalLabel,
    programWeeksTotal: TOTAL_BODY_BEGINNER.weeksTotal,
    programWeekCurrent: week,
    programCompletionPercent,
    level: mapLevelLabel(profile?.level),
    todayIndex,
    weekDays,
    today:
      todayKind === "rest"
        ? {
            kind: "rest",
            title: "Recupero attivo",
            scheduledTime: "-",
            plannedDurationMin: 15,
            muscleGroups: ["Mobilità"],
            optionalLightActivity:
              "Camminata leggera facoltativa (10-15 min). Niente carico intenso.",
            sessionsOnDay: 0,
          }
        : {
            kind: "workout",
            title: workoutTitle,
            scheduledTime: todayTime,
            secondaryTime: todaySlot?.secondaryPreferredTime ?? null,
            sessionsOnDay: todaySessionsOnDay as 0 | 1 | 2,
            plannedDurationMin,
            muscleGroups,
            secondaryTitle,
            primaryDone: todayPrimaryDone,
            secondaryDone: todaySecondaryDone,
          },
    progressSummary: {
      // Weekly counts — same basis as adherence (not all-time vs weekly goal).
      workoutsCompleted: weekCompleted,
      workoutsPlannedToDate: Math.max(weekGoal, 1),
      adherencePercent: adherence,
      totalMinutes,
      weekCompleted,
      weekGoal,
    },
    measurementReminder: profile
      ? null
      : {
          dueInDays: 9,
          label: "Aggiorna peso e circonferenze",
        },
    sampleTrend: trend,
    nextSessionLabel,
    cycleSessionNumber,
    cycleSessionsTotal,
  };
}

export function profileLevelCaption(profile: UserProfile | null): string {
  if (!profile) return "Beginner";
  return levelLabel(profile.level);
}
