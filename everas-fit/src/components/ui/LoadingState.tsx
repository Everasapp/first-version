export function LoadingState({ label = "Caricamento…" }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-[var(--ef-text-secondary)]">
      <div
        className="size-10 animate-spin rounded-full border-2 border-[var(--ef-border)] border-t-[var(--ef-primary)]"
        aria-hidden
      />
      <p className="text-sm">{label}</p>
    </div>
  );
}
