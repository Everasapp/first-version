"use client";

import type { ReactNode } from "react";

type Props = {
  selected: boolean;
  title: string;
  description?: string;
  onClick: () => void;
  multi?: boolean;
  icon?: ReactNode;
};

export function SelectableCard({
  selected,
  title,
  description,
  onClick,
  multi = false,
  icon,
}: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`w-full rounded-[1.1rem] border px-4 py-3.5 text-left transition ${
        selected
          ? "border-[rgb(34_211_197_/_55%)] bg-[rgb(34_211_197_/_12%)] shadow-[var(--ef-shadow-glow)]"
          : "border-[var(--ef-border)] bg-[var(--ef-elevated)] hover:border-[rgb(34_211_197_/_35%)]"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${
            selected
              ? "border-[var(--ef-primary)] bg-[var(--ef-primary)] text-[#0B1026]"
              : "border-[var(--ef-border)] text-transparent"
          }`}
          aria-hidden
        >
          {multi ? (selected ? "✓" : "") : selected ? "●" : ""}
        </span>
        {icon ? (
          <span
            className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${
              selected
                ? "bg-[rgb(34_211_197_/_22%)] text-[var(--ef-primary)]"
                : "bg-[rgb(139_92_246_/_12%)] text-[var(--ef-secondary)]"
            }`}
            aria-hidden
          >
            {icon}
          </span>
        ) : null}
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-[var(--ef-text)]">{title}</span>
          {description ? (
            <span className="mt-1 block text-xs leading-relaxed text-[var(--ef-text-secondary)]">
              {description}
            </span>
          ) : null}
        </span>
      </div>
    </button>
  );
}
