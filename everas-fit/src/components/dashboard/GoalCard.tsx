import Image from "next/image";
import { Badge } from "@/src/components/ui/Badge";
import { Card } from "@/src/components/ui/Card";
import { ProgressBar } from "@/src/components/ui/ProgressBar";
import type { DemoDashboard } from "@/src/demo/dashboard";
import { EVERA } from "@/src/content/evera";
import { it } from "@/src/i18n/it";

export function GoalCard({ data }: { data: DemoDashboard }) {
  return (
    <Card elevated className="relative overflow-hidden p-0">
      <div className="relative min-h-[168px] sm:min-h-[180px]">
        <Image
          src={EVERA.images.halfBody}
          alt={`${EVERA.name}, mezzo busto ufficiale EverasFit`}
          fill
          className="object-cover object-[68%_18%]"
          sizes="(max-width: 768px) 100vw, 640px"
          priority
        />
        <div className="absolute inset-0 bg-[linear-gradient(105deg,rgb(11_16_38_/_94%)_0%,rgb(11_16_38_/_78%)_40%,rgb(11_16_38_/_35%)_68%,rgb(11_16_38_/_55%)_100%)]" />
        <div className="relative z-10 flex h-full flex-col justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary">Obiettivo</Badge>
            <Badge tone="violet">
              {it.home.weekOf} {data.programWeekCurrent}/{data.programWeeksTotal}
            </Badge>
          </div>
          <div className="max-w-[78%]">
            <h2 className="text-lg font-extrabold leading-snug tracking-tight text-[var(--ef-text)] sm:text-xl">
              {data.goalLabel}
              <span className="mt-1 block text-sm font-semibold text-[var(--ef-text-secondary)]">
                Programma {data.programWeeksTotal} settimane
              </span>
            </h2>
            <ProgressBar
              value={data.programCompletionPercent}
              label={
                data.mode === "live"
                  ? `Avanzamento settimanale · ${data.progressSummary.weekCompleted ?? 0}/${data.progressSummary.weekGoal ?? data.progressSummary.workoutsPlannedToDate} sessioni`
                  : "Completamento percorso (demo)"
              }
              className="mt-3"
            />
            {data.mode === "live" && data.cycleSessionNumber != null ? (
              <p className="mt-2 text-xs font-medium text-[var(--ef-text-secondary)]">
                Ciclo {data.level} · sessione {data.cycleSessionNumber}/
                {data.cycleSessionsTotal ?? 7}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 border-t border-[var(--ef-border)] bg-[var(--ef-card)] px-3 py-3">
        {data.weekDays.map((day) => (
          <div key={day.key} className="flex flex-col items-center gap-1">
            <span className="text-[10px] font-medium text-[var(--ef-text-secondary)]">{day.label}</span>
            <span
              className={`flex size-7 items-center justify-center rounded-full text-[10px] font-bold ${
                day.status === "today"
                  ? day.kind === "rest"
                    ? "bg-[var(--ef-elevated)] text-[var(--ef-primary)] ring-2 ring-[var(--ef-primary)]"
                    : "bg-[var(--ef-primary)] text-[#0B1026]"
                  : day.status === "done"
                    ? "bg-[rgb(34_211_197_/_22%)] text-[var(--ef-primary)]"
                    : day.status === "missed"
                      ? "bg-[rgb(248_113_113_/_18%)] text-[var(--ef-error)]"
                      : day.status === "rest"
                        ? "border border-[var(--ef-border)] text-[var(--ef-text-secondary)]"
                        : "bg-[var(--ef-elevated)] text-[var(--ef-text-secondary)]"
              }`}
              title={`${day.key}: ${day.status}${day.kind === "rest" ? " (riposo)" : ""}${day.sessionsOnDay === 2 ? " · 2 sessioni" : ""}`}
            >
              {day.status === "done"
                ? "✓"
                : day.status === "missed"
                  ? "!"
                  : day.status === "rest"
                    ? "·"
                    : day.sessionsOnDay === 2
                      ? "2"
                      : day.label}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
