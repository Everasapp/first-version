import type { SelectHTMLAttributes } from "react";

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: Array<{ value: string; label: string }>;
};

export function Select({ label, options, id, className = "", ...props }: Props) {
  const selectId = id ?? label.toLowerCase().replace(/\s+/g, "-");

  return (
    <label className="flex w-full flex-col gap-2 text-sm" htmlFor={selectId}>
      <span className="font-medium text-[var(--ef-text)]">{label}</span>
      <select
        id={selectId}
        className={`min-h-[44px] rounded-[var(--ef-radius-md)] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-3 text-[var(--ef-text)] outline-none focus:border-[var(--ef-primary)] focus:ring-2 focus:ring-[rgb(34_211_197_/_25%)] ${className}`}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
