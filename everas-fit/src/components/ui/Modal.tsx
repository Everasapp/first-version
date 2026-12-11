"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "./Button";

export function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--ef-overlay)] p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ef-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[var(--ef-radius-xl)] border border-[var(--ef-border)] bg-[var(--ef-card)] p-5 shadow-[var(--ef-shadow-card)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="ef-modal-title" className="text-lg font-semibold text-[var(--ef-text)]">
            {title}
          </h2>
          <Button variant="ghost" size="icon" aria-label="Chiudi" onClick={onClose}>
            <X className="size-5" />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
