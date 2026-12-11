import type { InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string;
};

export function Checkbox({ label, id, className = "", ...props }: Props) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, "-");

  return (
    <label
      htmlFor={inputId}
      className={`inline-flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-[var(--ef-text)] ${className}`}
    >
      <input
        id={inputId}
        type="checkbox"
        className="size-5 rounded border-[var(--ef-border)] bg-[var(--ef-elevated)] text-[var(--ef-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ef-primary)]"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
