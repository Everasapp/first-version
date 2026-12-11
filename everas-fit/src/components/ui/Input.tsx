import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export function Input({ label, hint, id, className = "", ...props }: Props) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");

  return (
    <label className="flex w-full flex-col gap-2 text-sm" htmlFor={inputId}>
      <span className="font-medium text-[var(--ef-text)]">{label}</span>
      <input
        id={inputId}
        className={`min-h-[44px] rounded-[var(--ef-radius-md)] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-3 text-[var(--ef-text)] outline-none transition placeholder:text-[var(--ef-text-secondary)] focus:border-[var(--ef-primary)] focus:ring-2 focus:ring-[rgb(34_211_197_/_25%)] ${className}`}
        {...props}
      />
      {hint ? <span className="text-xs text-[var(--ef-text-secondary)]">{hint}</span> : null}
    </label>
  );
}
