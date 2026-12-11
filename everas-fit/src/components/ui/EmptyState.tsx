import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[var(--ef-radius-xl)] border border-dashed border-[var(--ef-border)] bg-[var(--ef-card)] p-5">
      <h3 className="text-base font-semibold text-[var(--ef-text)]">{title}</h3>
      <p className="text-sm leading-relaxed text-[var(--ef-text-secondary)]">{description}</p>
      {action}
    </div>
  );
}
