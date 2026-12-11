import type { ReactNode } from "react";

type Tone = "neutral" | "primary" | "violet" | "success" | "warning";

const tones: Record<Tone, string> = {
  neutral: "bg-[var(--ef-elevated)] text-[var(--ef-text-secondary)] border-[var(--ef-border)]",
  primary: "bg-[rgb(34_211_197_/_15%)] text-[var(--ef-primary)] border-[rgb(34_211_197_/_30%)]",
  violet: "bg-[rgb(139_92_246_/_18%)] text-[#c4b5fd] border-[rgb(139_92_246_/_35%)]",
  success: "bg-[rgb(52_211_153_/_15%)] text-[var(--ef-success)] border-[rgb(52_211_153_/_30%)]",
  warning: "bg-[rgb(251_191_36_/_12%)] text-[#fbbf24] border-[rgb(251_191_36_/_30%)]",
};

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-[var(--ef-radius-full)] border px-2.5 py-1 text-xs font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
