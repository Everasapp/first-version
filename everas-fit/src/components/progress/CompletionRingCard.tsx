"use client";

import { Card } from "@/src/components/ui/Card";
import { CircularProgress } from "@/src/components/ui/CircularProgress";
import type { CompletionStats } from "@/src/fitness/progress";

export function CompletionRingCard({ stats }: { stats: CompletionStats }) {
  return (
    <Card elevated className="space-y-4 p-5">
      <div className="flex items-center gap-5">
        <CircularProgress value={stats.percent} size={96} stroke={8} label={`${stats.percent}%`} />
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="text-base font-semibold text-[var(--ef-text)]">Completamento</h2>
          <p className="text-sm text-[var(--ef-text-secondary)]">
            {stats.completed} completate su {stats.planned} programmate
          </p>
          <p className="text-sm text-[var(--ef-primary)]">
            {stats.trainingMinutes} min effettivi
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-[var(--ef-bg)]/60 px-3 py-2">
          <p className="text-[var(--ef-text-muted)]">Principali</p>
          <p className="mt-0.5 font-semibold text-[var(--ef-text)]">
            {stats.completedPrimary}/{stats.plannedPrimary}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--ef-bg)]/60 px-3 py-2">
          <p className="text-[var(--ef-text-muted)]">Recupero</p>
          <p className="mt-0.5 font-semibold text-[var(--ef-text)]">
            {stats.completedSecondary}/{stats.plannedSecondary}
          </p>
        </div>
      </div>

      {stats.lastSessionPercent != null ? (
        <div className="rounded-xl border border-[var(--ef-border)] px-3 py-3">
          <p className="text-xs text-[var(--ef-text-muted)]">Ultima sessione</p>
          <p className="mt-1 text-sm font-semibold text-[var(--ef-text)]">
            {stats.lastSessionPercent}% completata
            {stats.lastSessionName ? ` · ${stats.lastSessionName}` : ""}
          </p>
          {stats.lastSessionDate ? (
            <p className="mt-0.5 text-xs text-[var(--ef-text-secondary)]">
              {new Date(stats.lastSessionDate).toLocaleString("it-IT")}
            </p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
