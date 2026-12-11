"use client";

import { useState } from "react";
import {
  WORK_LEVEL_LABEL,
  type MacroAreaStats,
  type WorkLevel,
} from "@/src/fitness/progress";

const BAR: Record<WorkLevel, string> = {
  none: "bg-[#1a2236]",
  light: "bg-[#6b7280]",
  moderate: "bg-[#8B5CF6]",
  high: "bg-[#22D3C5]",
};

const TRACK: Record<WorkLevel, string> = {
  none: "bg-[#121826]",
  light: "bg-[#1f2937]",
  moderate: "bg-[#2a2150]",
  high: "bg-[#0f3d3a]",
};

function AnatomyThumb({ src, label }: { src: string; label: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-[#1a2236] text-lg font-semibold text-[var(--ef-text-muted)]"
        aria-hidden
      >
        {label.slice(0, 1)}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={64}
      height={64}
      className="size-16 shrink-0 rounded-xl object-cover"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export function MacroAreaRow({
  area,
  expanded,
  onToggle,
}: {
  area: MacroAreaStats;
  expanded: boolean;
  onToggle: () => void;
}) {
  const pct = Math.round(area.share * 100);

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--ef-border)] bg-[var(--ef-card)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center gap-3 p-3 text-left"
      >
        <AnatomyThumb src={area.imagePath} label={area.labelIt} />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-[var(--ef-text)]">{area.labelIt}</p>
            <span className="shrink-0 text-xs text-[var(--ef-text-secondary)]">
              {WORK_LEVEL_LABEL[area.level]}
            </span>
          </div>
          <div className={`h-2 overflow-hidden rounded-full ${TRACK[area.level]}`}>
            <div
              className={`h-full rounded-full transition-all ${BAR[area.level]}`}
              style={{ width: area.level === "none" ? "0%" : `${Math.max(8, pct)}%` }}
            />
          </div>
        </div>
        <span className="text-[var(--ef-text-muted)]" aria-hidden>
          {expanded ? "▾" : "▸"}
        </span>
      </button>

      {expanded ? (
        <div className="space-y-3 border-t border-[var(--ef-border)] px-3 py-3">
          {area.lastTrainedAt ? (
            <p className="text-xs text-[var(--ef-text-secondary)]">
              Ultimo allenamento:{" "}
              {new Date(area.lastTrainedAt).toLocaleDateString("it-IT")}
            </p>
          ) : (
            <p className="text-xs text-[var(--ef-text-secondary)]">
              Nessun lavoro forza registrato in questo periodo.
            </p>
          )}

          {area.byDay.length > 1 ? (
            <div>
              <p className="mb-1 text-xs font-medium text-[var(--ef-text-muted)]">
                Andamento (indice indicativo)
              </p>
              <div className="flex h-10 items-end gap-0.5">
                {area.byDay.map((d) => {
                  const max = Math.max(...area.byDay.map((x) => x.score), 1);
                  const h = Math.max(4, Math.round((d.score / max) * 40));
                  return (
                    <div
                      key={d.date}
                      title={`${d.date}: ${d.score}`}
                      className="flex-1 rounded-t bg-[var(--ef-primary)]/70"
                      style={{ height: h }}
                    />
                  );
                })}
              </div>
            </div>
          ) : null}

          {area.exercises.length === 0 ? (
            <p className="text-xs text-[var(--ef-text-muted)]">Nessun esercizio in elenco.</p>
          ) : (
            <ul className="space-y-2">
              {area.exercises.slice(0, 12).map((ex) => (
                <li
                  key={`${ex.sessionId}-${ex.exerciseId}`}
                  className="text-xs text-[var(--ef-text-secondary)]"
                >
                  <span className="font-medium text-[var(--ef-text)]">{ex.nameIt}</span>
                  {" · "}
                  {ex.completedSets} serie
                  {ex.totalReps > 0 ? ` · ${ex.totalReps} rip` : ""}
                  {ex.workSec != null ? ` · ${ex.workSec}s` : ""}
                  {ex.loadKg != null ? ` · ${ex.loadKg} kg` : ""}
                  {" · "}
                  {new Date(ex.sessionDate).toLocaleDateString("it-IT")}
                </li>
              ))}
            </ul>
          )}

          <p className="text-[10px] leading-relaxed text-[var(--ef-text-muted)]">
            Indice indicativo di volume, non misura clinica di attivazione muscolare.
          </p>
        </div>
      ) : null}
    </div>
  );
}
