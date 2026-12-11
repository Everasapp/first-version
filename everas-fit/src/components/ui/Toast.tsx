import type { ReactNode } from "react";

export function Toast({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "success" | "error";
}) {
  const toneClass =
    tone === "success"
      ? "border-[var(--ef-success)] text-[var(--ef-success)]"
      : tone === "error"
        ? "border-[var(--ef-error)] text-[var(--ef-error)]"
        : "border-[var(--ef-primary)] text-[var(--ef-primary)]";

  return (
    <div
      role="status"
      className={`rounded-[var(--ef-radius-md)] border bg-[var(--ef-elevated)] px-3 py-2 text-sm ${toneClass}`}
    >
      {children}
    </div>
  );
}
