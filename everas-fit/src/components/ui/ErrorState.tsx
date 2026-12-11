import type { ReactNode } from "react";

export function ErrorState({
  title = "Qualcosa non ha funzionato",
  description,
  action,
}: {
  title?: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[var(--ef-radius-xl)] border border-[rgb(248_113_113_/_35%)] bg-[rgb(248_113_113_/_10%)] p-5">
      <h3 className="text-base font-semibold text-[var(--ef-error)]">{title}</h3>
      <p className="mt-2 text-sm text-[var(--ef-text-secondary)]">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
