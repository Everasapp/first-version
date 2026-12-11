"use client";

import { Card } from "@/src/components/ui/Card";
import type { EveraInsight } from "@/src/fitness/progress";

const TONE: Record<EveraInsight["tone"], string> = {
  encourage: "border-l-[var(--ef-primary)]",
  caution: "border-l-[#F59E0B]",
  neutral: "border-l-[var(--ef-violet,#8B5CF6)]",
};

export function EveraInsightsCard({ insights }: { insights: EveraInsight[] }) {
  if (insights.length === 0) return null;

  return (
    <Card elevated className="space-y-3 p-5">
      <div>
        <h2 className="text-base font-semibold text-[var(--ef-text)]">Consigli di Evera</h2>
        <p className="mt-0.5 text-xs text-[var(--ef-text-secondary)]">
          Osservazioni basate sulle tue sessioni salvate, senza suggerimenti forzati.
        </p>
      </div>
      <ul className="space-y-2">
        {insights.map((item) => (
          <li
            key={item.id}
            className={`rounded-xl border border-[var(--ef-border)] border-l-4 bg-[var(--ef-bg)]/40 px-3 py-2.5 text-sm leading-relaxed text-[var(--ef-text-secondary)] ${TONE[item.tone]}`}
          >
            {item.text}
          </li>
        ))}
      </ul>
    </Card>
  );
}
