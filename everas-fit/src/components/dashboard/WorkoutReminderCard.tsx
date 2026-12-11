"use client";

import { Bell, BellOff } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import type { ReminderPromptState } from "@/src/hooks/useWorkoutReminder";
import { SNOOZE_MINUTES, type SnoozeMinutes } from "@/src/lib/notifications/workoutReminder";

export type ReminderPreview = {
  levelLabel: string;
  sessionLabel: string;
  focusLabel: string;
  durationMin: number;
};

type Props = {
  prompt: ReminderPromptState;
  permission: NotificationPermission | "unsupported";
  preview: ReminderPreview;
  onEnable: () => void;
  onAccept: () => void;
  onDismiss: () => void;
  onSnooze: (minutes: SnoozeMinutes) => void;
  onPreviewDue?: () => void;
};

export function WorkoutReminderCard({
  prompt,
  permission,
  preview,
  onEnable,
  onAccept,
  onDismiss,
  onSnooze,
  onPreviewDue,
}: Props) {
  if (permission === "unsupported") return null;

  if (prompt.kind === "due") {
    const level = (prompt.levelLabel ?? preview.levelLabel).toUpperCase();
    const session = (prompt.sessionLabel ?? preview.sessionLabel).toUpperCase();
    const focus = prompt.focusLabel ?? preview.focusLabel;
    const duration = prompt.durationMin ?? preview.durationMin;

    return (
      <Card className="space-y-4 border-[rgb(34_211_197_/_28%)] bg-[rgb(15_22_48_/_92%)] p-4 shadow-[0_0_0_1px_rgb(34_211_197_/_18%),0_16px_40px_rgb(0_0_0_/_35%)] sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="size-4 text-[var(--ef-primary)]" aria-hidden />
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--ef-primary)]">
              EverasFit
            </span>
          </div>
          <span className="text-xs font-medium text-[var(--ef-text-secondary)]">Adesso</span>
        </div>

        <div>
          <h3 className="text-[1.35rem] font-extrabold leading-tight tracking-tight text-[var(--ef-text)] sm:text-2xl">
            È il momento di allenarti!
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ef-text-secondary)]">
            Evera ti aspetta per il tuo allenamento di oggi.
          </p>
        </div>

        <div className="rounded-[1rem] border border-[var(--ef-border)] bg-[rgb(11_16_38_/_75%)] px-3.5 py-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ef-text-secondary)]">
            {level} · {session}
          </p>
          <p className="mt-1 text-base font-extrabold tracking-tight text-[var(--ef-text)]">
            {focus}
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--ef-primary)]">
            {duration} minuti di allenamento
          </p>
        </div>

        <Button className="w-full" size="lg" onClick={onAccept}>
          Inizia adesso
        </Button>

        <div>
          <p className="mb-2.5 text-center text-sm text-[var(--ef-text-secondary)]">
            Preferisci posticipare?
          </p>
          <div className="grid grid-cols-3 gap-2">
            {SNOOZE_MINUTES.map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => onSnooze(min)}
                className="min-h-[44px] rounded-[999px] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-2 text-sm font-semibold text-[var(--ef-text)] transition hover:border-[var(--ef-primary)] hover:text-[var(--ef-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ef-primary)]"
              >
                {min} min
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="mt-3 w-full text-center text-xs font-medium text-[var(--ef-text-secondary)] underline-offset-2 hover:underline"
          >
            Chiudi per ora
          </button>
        </div>
      </Card>
    );
  }

  if (permission === "default") {
    return (
      <Card className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Bell className="size-4 text-[var(--ef-primary)]" aria-hidden />
          <p className="text-sm font-semibold text-[var(--ef-text)]">
            Reminder sul telefono
          </p>
        </div>
        <p className="text-sm text-[var(--ef-text-secondary)]">
          Evera ti avvisa all&apos;orario. Potrai iniziare subito o posticipare di 10–60
          minuti.
        </p>
        <Button onClick={onEnable}>Attiva reminder</Button>
      </Card>
    );
  }

  if (permission === "denied") {
    return (
      <Card className="flex items-start gap-2 p-3">
        <BellOff className="mt-0.5 size-4 shrink-0 text-[var(--ef-text-secondary)]" aria-hidden />
        <p className="text-xs text-[var(--ef-text-secondary)]">
          Notifiche disattivate nelle impostazioni del dispositivo. Riattivale per i reminder
          EverasFit.
        </p>
      </Card>
    );
  }

  if (permission === "granted") {
    return (
      <Card className="flex flex-wrap items-center justify-between gap-2 p-3">
        <div className="flex items-center gap-2">
          <Bell className="size-4 shrink-0 text-[var(--ef-primary)]" aria-hidden />
          <p className="text-xs text-[var(--ef-text-secondary)]">
            Reminder attivi · accetta o posticipa di 10–60 min
          </p>
        </div>
        {onPreviewDue ? (
          <button
            type="button"
            onClick={onPreviewDue}
            className="text-xs font-semibold text-[var(--ef-primary)] underline-offset-2 hover:underline"
          >
            Anteprima
          </button>
        ) : null}
      </Card>
    );
  }

  return null;
}
