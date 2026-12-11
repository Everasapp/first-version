"use client";

import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { DEFAULT_PREFERRED_TIME, WEEKDAY_OPTIONS } from "@/src/profile/labels";
import {
  countTrainingDays,
  countWeeklySessions,
  everaFrequencyAdvice,
  expandWeekSchedule,
  setDaySessionsOnSchedule,
  type SessionsOnDay,
} from "@/src/profile/schedule";
import type { DaySchedule, FitnessLevel, WeekdayIndex } from "@/src/profile/types";

type Props = {
  schedule: DaySchedule[];
  level: FitnessLevel;
  onChange: (schedule: DaySchedule[]) => void;
  /** Compact copy for profile vs onboarding. */
  showEveraTips?: boolean;
};

export function WeekScheduleEditor({
  schedule,
  level,
  onChange,
  showEveraTips = true,
}: Props) {
  const week = expandWeekSchedule(schedule);
  const days = countTrainingDays(week);
  const sessions = countWeeklySessions(week);
  const tips = everaFrequencyAdvice(week, level);

  const setSessions = (day: WeekdayIndex, value: SessionsOnDay) => {
    onChange(setDaySessionsOnSchedule(week, day, value));
  };

  const setPrimaryTime = (day: WeekdayIndex, preferredTime: string) => {
    onChange(
      week.map((slot) =>
        slot.dayOfWeek === day
          ? { ...slot, preferredTime: preferredTime || DEFAULT_PREFERRED_TIME }
          : slot,
      ),
    );
  };

  const setSecondaryTime = (day: WeekdayIndex, secondaryPreferredTime: string) => {
    onChange(
      week.map((slot) =>
        slot.dayOfWeek === day
          ? {
              ...slot,
              secondaryPreferredTime: secondaryPreferredTime || "19:30",
            }
          : slot,
      ),
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[0.75rem] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-3 py-2 text-sm text-[var(--ef-text)]">
        <p>
          <span className="font-semibold">{days}</span> giorn
          {days === 1 ? "o" : "i"} ·{" "}
          <span className="font-semibold">{sessions}</span> session
          {sessions === 1 ? "e" : "i"} / settimana
          <span className="text-[var(--ef-text-secondary)]"> (max 14)</span>
        </p>
      </div>

      {showEveraTips && tips.length > 0 ? (
        <div className="space-y-1.5 rounded-[0.75rem] border border-[rgb(34_211_197_/_25%)] bg-[rgb(34_211_197_/_8%)] px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ef-primary)]">
            Consigli di Evera
          </p>
          {tips.map((tip) => (
            <p key={tip} className="text-sm leading-relaxed text-[var(--ef-text)]">
              {tip}
            </p>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        {WEEKDAY_OPTIONS.map((day) => {
          const slot = week.find((s) => s.dayOfWeek === day.value)!;
          const sessionsOnDay = slot.sessionsOnDay;
          return (
            <div
              key={day.value}
              className="space-y-2 rounded-[1rem] border border-[var(--ef-border)] bg-[var(--ef-card)] p-3"
            >
              <p className="text-sm font-semibold text-[var(--ef-text)]">{day.label}</p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { value: 0 as const, label: "Riposo" },
                    { value: 1 as const, label: "1 sessione" },
                    { value: 2 as const, label: "2 sessioni" },
                  ] as const
                ).map((option) => (
                  <Button
                    key={option.value}
                    type="button"
                    className="!min-h-[40px] !px-3 !text-xs"
                    variant={sessionsOnDay === option.value ? "primary" : "secondary"}
                    onClick={() => setSessions(day.value, option.value)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>

              {sessionsOnDay >= 1 ? (
                <Input
                  label={`Orario 1ª sessione (${day.short})`}
                  type="time"
                  value={slot.preferredTime || DEFAULT_PREFERRED_TIME}
                  onChange={(event) =>
                    setPrimaryTime(day.value, event.target.value || DEFAULT_PREFERRED_TIME)
                  }
                />
              ) : null}

              {sessionsOnDay === 2 ? (
                <>
                  <Input
                    label={`Orario 2ª sessione leggera (${day.short})`}
                    type="time"
                    value={slot.secondaryPreferredTime || "19:30"}
                    onChange={(event) =>
                      setSecondaryTime(day.value, event.target.value || "19:30")
                    }
                  />
                  <p className="text-[11px] text-[var(--ef-text-secondary)]">
                    Seconda sessione: mobilità / stretching / respirazione · non avanza il
                    ciclo delle 7.
                  </p>
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
