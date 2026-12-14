"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Footprints,
  Moon,
  Scale,
} from "lucide-react";
import type { WorkoutSessionRecord } from "@/src/fitness/types";
import type { WalkSessionRecord } from "@/src/walk/types";
import type { DaySchedule } from "@/src/profile/types";
import {
  buildActivityMonth,
  buildDayDetail,
  MONTH_LABELS_IT,
  statusLabelIt,
  type ActivityDayMarkers,
} from "@/src/fitness/progress/activityCalendar";
import { formatDistanceKm, formatSpeedKmh } from "@/src/walk/estimates";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Modal } from "@/src/components/ui/Modal";

const WEEKDAYS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"] as const;

function DayCell({
  day,
  onSelect,
}: {
  day: ActivityDayMarkers;
  onSelect: (key: string) => void;
}) {
  const hasActivity =
    day.workoutsCompleted +
      day.workoutsPartial +
      day.workoutsPending +
      day.walksCompleted +
      day.walksPartial +
      day.walksPending +
      day.measurementsLogged >
    0;

  return (
    <button
      type="button"
      disabled={!day.inMonth}
      onClick={() => day.inMonth && onSelect(day.dateKey)}
      className={`flex min-h-[64px] flex-col items-center rounded-xl border p-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ef-primary)] ${
        !day.inMonth
          ? "border-transparent opacity-25"
          : day.isToday
            ? "border-[var(--ef-primary)] bg-[rgb(34_211_197_/_12%)]"
            : hasActivity
              ? "border-[var(--ef-border)] bg-[var(--ef-elevated)]/40 hover:border-[var(--ef-primary)]"
              : "border-transparent hover:bg-[var(--ef-elevated)]/30"
      }`}
      aria-label={`${day.dateKey}${hasActivity ? ", attività registrate" : ""}`}
    >
      <span
        className={`text-xs font-bold tabular-nums ${
          day.isToday ? "text-[var(--ef-primary)]" : "text-[var(--ef-text)]"
        }`}
      >
        {day.dayOfMonth}
      </span>
      <span className="mt-1 flex flex-wrap items-center justify-center gap-0.5">
        {day.workoutsCompleted > 0 ? (
          <Dumbbell className="size-3 text-[var(--ef-primary)]" aria-hidden />
        ) : day.workoutsPartial > 0 ? (
          <Dumbbell className="size-3 text-[var(--ef-primary)] opacity-50" aria-hidden />
        ) : day.workoutsPending > 0 ? (
          <Dumbbell className="size-3 text-[#fbbf24]" aria-hidden />
        ) : null}
        {day.walksCompleted > 0 ? (
          <Footprints className="size-3 text-[var(--ef-secondary)]" aria-hidden />
        ) : day.walksPartial > 0 ? (
          <Footprints className="size-3 text-[var(--ef-secondary)] opacity-50" aria-hidden />
        ) : day.walksPending > 0 ? (
          <Footprints className="size-3 text-[#fbbf24]" aria-hidden />
        ) : null}
        {day.measurementsLogged > 0 ? (
          <Scale className="size-3 text-[var(--ef-text-secondary)]" aria-hidden />
        ) : null}
        {day.plannedRest && !hasActivity ? (
          <Moon className="size-3 text-[var(--ef-text-secondary)]/70" aria-hidden />
        ) : null}
      </span>
    </button>
  );
}

export function ActivityCalendar({
  history,
  walks,
  schedule,
}: {
  history: WorkoutSessionRecord[];
  walks: WalkSessionRecord[];
  schedule: DaySchedule[];
}) {
  const now = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const { days, summary } = useMemo(
    () =>
      buildActivityMonth({
        year: cursor.year,
        monthIndex: cursor.month,
        history,
        walks,
        schedule,
        today: now,
      }),
    [cursor.year, cursor.month, history, walks, schedule, now],
  );

  const detail = useMemo(() => {
    if (!selectedKey) return null;
    return buildDayDetail({ dateKey: selectedKey, history, walks });
  }, [selectedKey, history, walks]);

  const isCurrentMonth =
    cursor.year === now.getFullYear() && cursor.month === now.getMonth();

  const shiftMonth = (delta: number) => {
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-full border border-[var(--ef-border)] text-[var(--ef-text)]"
            onClick={() => shiftMonth(-1)}
            aria-label="Mese precedente"
          >
            <ChevronLeft className="size-5" />
          </button>
          <div className="text-center">
            <h2 className="text-lg font-extrabold tracking-tight text-[var(--ef-text)]">
              {MONTH_LABELS_IT[cursor.month]} {cursor.year}
            </h2>
            {!isCurrentMonth ? (
              <button
                type="button"
                className="mt-0.5 text-xs font-semibold text-[var(--ef-primary)]"
                onClick={() =>
                  setCursor({ year: now.getFullYear(), month: now.getMonth() })
                }
              >
                Torna a oggi
              </button>
            ) : null}
          </div>
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-full border border-[var(--ef-border)] text-[var(--ef-text)]"
            onClick={() => shiftMonth(1)}
            aria-label="Mese successivo"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wide text-[var(--ef-text-secondary)]">
          {WEEKDAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => (
            <DayCell key={day.dateKey + String(day.inMonth)} day={day} onSelect={setSelectedKey} />
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-[var(--ef-text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <Dumbbell className="size-3 text-[var(--ef-primary)]" /> Completata
          </span>
          <span className="inline-flex items-center gap-1">
            <Dumbbell className="size-3 text-[var(--ef-primary)] opacity-50" /> Parziale
          </span>
          <span className="inline-flex items-center gap-1">
            <Footprints className="size-3 text-[#fbbf24]" /> In sospeso
          </span>
          <span className="inline-flex items-center gap-1">
            <Moon className="size-3" /> Recupero programmato
          </span>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <SummaryChip label="Allenamenti" value={String(summary.workoutsCompleted)} />
        <SummaryChip label="Camminate" value={String(summary.walksCompleted)} />
        <SummaryChip
          label="Passi"
          value={summary.totalSteps.toLocaleString("it-IT")}
        />
        <SummaryChip label="Km" value={summary.totalKm.toFixed(1)} />
        <SummaryChip
          label="Minuti"
          value={String(summary.totalActivityMin)}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      <Modal
        open={selectedKey != null && detail != null}
        onClose={() => setSelectedKey(null)}
        title={
          selectedKey
            ? new Date(selectedKey + "T12:00:00").toLocaleDateString("it-IT", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })
            : "Giorno"
        }
      >
        {detail ? (
          <div className="space-y-4">
            {detail.workouts.length === 0 &&
            detail.walks.length === 0 &&
            detail.measurements.length === 0 ? (
              <p className="text-sm text-[var(--ef-text-secondary)]">
                Nessuna attività registrata in questo giorno.
              </p>
            ) : null}

            {detail.workouts.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-[var(--ef-border)] p-3"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ef-text)]">
                  <Dumbbell className="size-4 text-[var(--ef-primary)]" />
                  {w.name}
                  <span className="text-[10px] font-bold uppercase text-[var(--ef-text-secondary)]">
                    {statusLabelIt(w.status)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--ef-text-secondary)]">
                  {w.durationMin} min · {w.exercisesCompleted}/{w.exercisesTotal}{" "}
                  esercizi
                  {w.kind === "secondary_mobility" ? " · mobilità" : ""}
                </p>
              </div>
            ))}

            {detail.walks.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-[var(--ef-border)] p-3"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ef-text)]">
                  <Footprints className="size-4 text-[var(--ef-secondary)]" />
                  Camminata
                  <span className="text-[10px] font-bold uppercase text-[var(--ef-text-secondary)]">
                    {statusLabelIt(w.status)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--ef-text-secondary)]">
                  {w.durationMin} min · {w.steps.toLocaleString("it-IT")} passi ·{" "}
                  {formatDistanceKm(w.distanceMeters)}
                  {w.distanceSource === "estimated_stride" ? " (stima)" : ""}
                  {w.caloriesKcal != null ? ` · ${w.caloriesKcal} kcal` : ""}
                  {w.averageSpeedMps != null
                    ? ` · ${formatSpeedKmh(w.averageSpeedMps)}`
                    : ""}
                </p>
              </div>
            ))}

            {detail.measurements.map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-[var(--ef-border)] p-3 text-sm"
              >
                <Scale className="mr-1 inline size-4" />
                {m.label}: {m.value}
              </div>
            ))}

            <Button variant="secondary" className="w-full" onClick={() => setSelectedKey(null)}>
              Chiudi
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function SummaryChip({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[var(--ef-border)] bg-[var(--ef-card)] px-3 py-2.5 ${className}`}
    >
      <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ef-text-secondary)]">
        {label}
      </p>
      <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[var(--ef-text)]">
        {value}
      </p>
    </div>
  );
}
