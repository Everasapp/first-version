"use client";

import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Checkbox } from "@/src/components/ui/Checkbox";
import { Input } from "@/src/components/ui/Input";
import { getExercise } from "@/src/fitness/catalog/exercises";
import { TOTAL_BODY_BEGINNER } from "@/src/fitness/programs/total-body-beginner";
import type { ProgramExerciseRef, UserProgramSettings, WeekdayKey } from "@/src/fitness/types";

const WEEKDAY_LABELS: Array<{ key: WeekdayKey; label: string }> = [
  { key: 0, label: "Lun" },
  { key: 1, label: "Mar" },
  { key: 2, label: "Mer" },
  { key: 3, label: "Gio" },
  { key: 4, label: "Ven" },
  { key: 5, label: "Sab" },
  { key: 6, label: "Dom" },
];

export function ProgramSettingsPanel({
  settings,
  onChange,
}: {
  settings: UserProgramSettings;
  onChange: (partial: Partial<UserProgramSettings>) => void;
}) {
  const mains = [...settings.mainExercises].sort((a, b) => a.order - b.order);

  const move = (index: number, direction: -1 | 1) => {
    const next = [...mains];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    const tmp = next[index]!;
    next[index] = next[target]!;
    next[target] = tmp;
    onChange({
      mainExercises: next.map((item, order) => ({ ...item, order })),
    });
  };

  const toggleExercise = (exerciseId: string, enabled: boolean) => {
    onChange({
      mainExercises: settings.mainExercises.map((item) =>
        item.exerciseId === exerciseId ? { ...item, enabled } : item,
      ),
    });
  };

  const removeExercise = (exerciseId: string) => {
    onChange({
      mainExercises: settings.mainExercises
        .filter((item) => item.exerciseId !== exerciseId)
        .map((item, order) => ({ ...item, order })),
    });
  };

  const addExercise = (exerciseId: string) => {
    if (settings.mainExercises.some((item) => item.exerciseId === exerciseId)) return;
    const entry: ProgramExerciseRef = {
      exerciseId,
      order: settings.mainExercises.length,
      enabled: true,
    };
    onChange({ mainExercises: [...settings.mainExercises, entry] });
  };

  const availableToAdd = TOTAL_BODY_BEGINNER.mainExerciseIds.filter(
    (id) => !settings.mainExercises.some((item) => item.exerciseId === id),
  );

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <div>
        <h2 className="text-base font-extrabold text-[var(--ef-text)]">
          Personalizza il programma
        </h2>
        <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">
          Salvato in locale sul dispositivo. Potrai sincronizzarlo più avanti.
        </p>
      </div>

      <Input
        label="Data di inizio"
        type="date"
        value={settings.startDate}
        onChange={(event) => onChange({ startDate: event.target.value })}
      />

      <Input
        label="Orario allenamento"
        type="time"
        value={settings.scheduledTime}
        onChange={(event) => onChange({ scheduledTime: event.target.value })}
      />

      <div>
        <p className="mb-2 text-sm font-medium text-[var(--ef-text)]">Giorni della settimana</p>
        <div className="flex flex-wrap gap-2">
          {WEEKDAY_LABELS.map((day) => {
            const active = settings.weekdays.includes(day.key);
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => {
                  const weekdays = active
                    ? settings.weekdays.filter((value) => value !== day.key)
                    : [...settings.weekdays, day.key].sort((a, b) => a - b);
                  onChange({
                    weekdays: weekdays as WeekdayKey[],
                    sessionsPerWeek: weekdays.length,
                  });
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "bg-[var(--ef-primary)] text-[#0B1026]"
                    : "border border-[var(--ef-border)] text-[var(--ef-text-secondary)]"
                }`}
              >
                {day.label}
              </button>
            );
          })}
        </div>
      </div>

      <Checkbox
        label="Uso manubri (altrimenti varianti a corpo libero)"
        checked={settings.useDumbbells}
        onChange={(event) => onChange({ useDumbbells: event.target.checked })}
      />

      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-[var(--ef-text)]">
          Peso manubri · {settings.dumbbellKg.toFixed(1)} kg
        </span>
        <input
          type="range"
          min={0.5}
          max={2}
          step={0.5}
          value={settings.dumbbellKg}
          disabled={!settings.useDumbbells}
          onChange={(event) => onChange({ dumbbellKg: Number(event.target.value) })}
          className="accent-[var(--ef-primary)]"
        />
      </label>

      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-[var(--ef-text)]">
          Recupero · {settings.restSec}s
        </span>
        <input
          type="range"
          min={60}
          max={90}
          step={5}
          value={settings.restSec}
          onChange={(event) => onChange({ restSec: Number(event.target.value) })}
          className="accent-[var(--ef-secondary)]"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Serie (vuoto = da progressione)"
          type="number"
          min={1}
          max={3}
          value={settings.setsOverride ?? ""}
          onChange={(event) =>
            onChange({
              setsOverride: event.target.value ? Number(event.target.value) : null,
            })
          }
        />
        <Input
          label="Ripetizioni (vuoto = da progressione)"
          type="number"
          min={6}
          max={15}
          value={settings.repsOverride ?? ""}
          onChange={(event) =>
            onChange({
              repsOverride: event.target.value ? Number(event.target.value) : null,
            })
          }
        />
      </div>

      <Input
        label="Nota sul ritmo"
        value={settings.tempoNote}
        onChange={(event) => onChange({ tempoNote: event.target.value })}
      />

      <div className="space-y-2">
        <p className="text-sm font-medium text-[var(--ef-text)]">Esercizi principali</p>
        {mains.map((item, index) => {
          const exercise = getExercise(item.exerciseId);
          if (!exercise) return null;
          return (
            <div
              key={item.exerciseId}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--ef-border)] p-3"
            >
              <Checkbox
                label={exercise.nameIt}
                checked={item.enabled}
                onChange={(event) =>
                  toggleExercise(item.exerciseId, event.target.checked)
                }
              />
              <div className="ml-auto flex gap-1">
                <Button
                  variant="ghost"
                  className="min-h-[36px] px-2 text-xs"
                  onClick={() => move(index, -1)}
                >
                  Su
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-[36px] px-2 text-xs"
                  onClick={() => move(index, 1)}
                >
                  Giù
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-[36px] px-2 text-xs text-[var(--ef-error)]"
                  onClick={() => removeExercise(item.exerciseId)}
                >
                  Elimina
                </Button>
              </div>
            </div>
          );
        })}
        {availableToAdd.length > 0 ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {availableToAdd.map((id) => {
              const exercise = getExercise(id);
              if (!exercise) return null;
              return (
                <Button
                  key={id}
                  variant="secondary"
                  className="text-xs"
                  onClick={() => addExercise(id)}
                >
                  + {exercise.nameIt}
                </Button>
              );
            })}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
