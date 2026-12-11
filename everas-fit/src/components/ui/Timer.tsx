"use client";

import { useEffect, useState } from "react";
import { Button } from "./Button";

export function Timer({ initialSeconds = 60 }: { initialSeconds?: number }) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running || seconds <= 0) return;
    const id = window.setInterval(() => {
      setSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, seconds]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="flex items-center gap-3 rounded-[var(--ef-radius-lg)] border border-[var(--ef-border)] bg-[var(--ef-elevated)] p-4">
      <p className="min-w-[4.5rem] font-mono text-2xl font-semibold text-[var(--ef-text)]" aria-live="polite">
        {mm}:{ss}
      </p>
      <Button variant="secondary" onClick={() => setRunning((value) => !value)}>
        {running ? "Pausa" : "Avvia"}
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          setRunning(false);
          setSeconds(initialSeconds);
        }}
      >
        Reset
      </Button>
    </div>
  );
}
