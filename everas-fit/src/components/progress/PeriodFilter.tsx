"use client";

import type { ProgressPeriod } from "@/src/fitness/progress";

const OPTIONS: { id: ProgressPeriod; label: string }[] = [
  { id: "week", label: "Settimana" },
  { id: "month", label: "Mese" },
  { id: "total", label: "Totale" },
];

export function PeriodFilter({
  value,
  onChange,
}: {
  value: ProgressPeriod;
  onChange: (period: ProgressPeriod) => void;
}) {
  return (
    <div
      className="flex gap-1 rounded-2xl border border-[var(--ef-border)] bg-[var(--ef-elevated)] p-1"
      role="tablist"
      aria-label="Periodo"
    >
      {OPTIONS.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              active
                ? "bg-[var(--ef-primary)] text-[var(--ef-on-primary,#041018)]"
                : "text-[var(--ef-text-secondary)] hover:text-[var(--ef-text)]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
