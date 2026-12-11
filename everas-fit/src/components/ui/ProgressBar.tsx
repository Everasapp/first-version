export function ProgressBar({
  value,
  label,
  className = "",
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div className={`w-full ${className}`}>
      {label ? (
        <div className="mb-2 flex items-center justify-between gap-3 text-sm">
          <span className="text-[var(--ef-text-secondary)]">{label}</span>
          <span className="font-semibold text-[var(--ef-primary)]">{clamped}%</span>
        </div>
      ) : null}
      <div
        className="h-2.5 overflow-hidden rounded-[var(--ef-radius-full)] bg-[rgb(41_53_80_/_80%)]"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progresso"}
      >
        <div
          className="h-full rounded-[var(--ef-radius-full)] bg-[image:var(--ef-gradient-progress)] transition-[width] duration-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
