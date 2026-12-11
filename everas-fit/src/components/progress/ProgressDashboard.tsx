"use client";

import { useMemo, useState } from "react";
import { EmptyState } from "@/src/components/ui/EmptyState";
import {
  buildEveraInsights,
  computeCompletionStats,
  computeMuscleWork,
  resolvePeriodRange,
  type ProgressPeriod,
} from "@/src/fitness/progress";
import type { WorkoutSessionRecord } from "@/src/fitness/types";
import type { DaySchedule } from "@/src/profile/types";
import { CompletionRingCard } from "./CompletionRingCard";
import { EveraInsightsCard } from "./EveraInsightsCard";
import { MacroAreaRow } from "./MacroAreaRow";
import { PeriodFilter } from "./PeriodFilter";

export function ProgressDashboard({
  history,
  schedule,
}: {
  history: WorkoutSessionRecord[];
  schedule: DaySchedule[];
}) {
  const [period, setPeriod] = useState<ProgressPeriod>("week");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const range = useMemo(() => resolvePeriodRange(period), [period]);

  const completion = useMemo(
    () => computeCompletionStats(history, schedule, range, period),
    [history, schedule, range, period],
  );

  const macros = useMemo(() => computeMuscleWork(history, range), [history, range]);

  const insights = useMemo(
    () => buildEveraInsights({ period, history, completion, macros }),
    [period, history, completion, macros],
  );

  const empty = history.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <PeriodFilter value={period} onChange={setPeriod} />

      {empty ? (
        <EmptyState
          title="Il tuo percorso inizia qui"
          description="Completa il primo allenamento guidato: poi vedrai completamento, minuti e come hai allenato spalle, petto, schiena e il resto del corpo — solo con i tuoi dati reali."
        />
      ) : (
        <>
          <CompletionRingCard stats={completion} />

          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--ef-text)]">
                Come hai allenato il tuo corpo
              </h2>
              <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">
                Distribuzione indicativa del lavoro nel periodo selezionato. Non è una misura clinica.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {macros.map((area) => (
                <MacroAreaRow
                  key={area.id}
                  area={area}
                  expanded={expandedId === area.id}
                  onToggle={() =>
                    setExpandedId((cur) => (cur === area.id ? null : area.id))
                  }
                />
              ))}
            </div>
          </section>

          <EveraInsightsCard insights={insights} />

          <details className="rounded-2xl border border-[var(--ef-border)] bg-[var(--ef-card)] p-4">
            <summary className="cursor-pointer text-sm font-semibold text-[var(--ef-text)]">
              Storico sessioni
            </summary>
            <ul className="mt-3 space-y-2">
              {history
                .filter((s) => {
                  const t = Date.parse(s.startedAt);
                  return t >= range.start.getTime() && t <= range.end.getTime();
                })
                .map((session) => (
                  <li
                    key={session.id}
                    className="rounded-xl bg-[var(--ef-bg)]/50 px-3 py-2 text-xs text-[var(--ef-text-secondary)]"
                  >
                    <span className="font-semibold text-[var(--ef-text)]">
                      {session.sessionName ?? "Sessione"}
                    </span>
                    {" · "}
                    {session.completionPercent}% ·{" "}
                    {Math.round(session.durationSec / 60)} min ·{" "}
                    {new Date(session.startedAt).toLocaleString("it-IT")}
                    {session.sessionKind === "secondary_mobility" ? " · recupero" : ""}
                  </li>
                ))}
            </ul>
          </details>
        </>
      )}
    </div>
  );
}
