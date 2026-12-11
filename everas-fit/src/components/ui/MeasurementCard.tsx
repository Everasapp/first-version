import type { ReactNode } from "react";
import { Card } from "./Card";

export function MeasurementCard({
  icon,
  label,
  value,
  tone = "cyan",
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone?: "cyan" | "violet" | "outline";
}) {
  const toneClass =
    tone === "cyan"
      ? "bg-[rgb(34_211_197_/_16%)] border-[rgb(34_211_197_/_30%)]"
      : tone === "violet"
        ? "bg-[rgb(139_92_246_/_18%)] border-[rgb(139_92_246_/_35%)]"
        : "bg-[var(--ef-elevated)] border-[rgb(34_211_197_/_40%)]";

  return (
    <Card
      className={`flex min-h-[96px] flex-col justify-between gap-2 p-2.5 sm:min-h-[104px] sm:p-3 ${toneClass}`}
    >
      <div
        className={`flex size-8 items-center justify-center rounded-lg ${
          tone === "violet" ? "text-[#c4b5fd]" : "text-[var(--ef-primary)]"
        }`}
      >
        {icon}
      </div>
      <div>
        <p className="text-base font-extrabold leading-none tracking-tight text-[var(--ef-text)] sm:text-lg">
          {value}
        </p>
        <p className="mt-1 text-[10px] leading-snug font-medium text-[var(--ef-text-secondary)] sm:text-[11px]">
          {label}
        </p>
      </div>
    </Card>
  );
}
