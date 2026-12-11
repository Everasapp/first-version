"use client";

import { MicOff, AlertCircle } from "lucide-react";
import type { EveraVoiceUiState } from "@/src/lib/evera/types";
import { usePrefersReducedMotion } from "@/src/hooks/usePrefersReducedMotion";

const STATUS_LABEL: Record<EveraVoiceUiState, string> = {
  idle: "Evera è pronta",
  preparing: "Evera sta preparando…",
  speaking: "Evera sta parlando",
  paused: "Audio in pausa",
  muted: "Voce disattivata",
  error: "Voce non disponibile",
};

export function EveraVoiceOrb({
  state,
  size = 44,
  animationsEnabled = true,
  showLabel = false,
  className = "",
}: {
  state: EveraVoiceUiState;
  size?: number;
  animationsEnabled?: boolean;
  showLabel?: boolean;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const animate =
    animationsEnabled && !reduced && (state === "speaking" || state === "preparing");

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
        role="img"
        aria-label={STATUS_LABEL[state]}
      >
        {animate ? (
          <>
            <span
              className={`absolute inset-0 rounded-full bg-[rgb(34_211_197_/_25%)] ${
                state === "speaking"
                  ? "animate-[ef-orb-ring_1.8s_ease-in-out_infinite]"
                  : "animate-[ef-orb-ring_2.8s_ease-in-out_infinite]"
              }`}
            />
            <span
              className={`absolute inset-[12%] rounded-full bg-[rgb(139_92_246_/_22%)] ${
                state === "speaking"
                  ? "animate-[ef-orb-ring_1.8s_ease-in-out_infinite_0.3s]"
                  : ""
              }`}
            />
          </>
        ) : null}

        <span
          className={`relative z-10 block rounded-full shadow-[0_0_18px_rgb(34_211_197_/_28%)] ${
            animate && state === "speaking"
              ? "animate-[ef-orb-pulse_1.4s_ease-in-out_infinite]"
              : animate && state === "preparing"
                ? "animate-[ef-orb-pulse_2.4s_ease-in-out_infinite]"
                : ""
          }`}
          style={{
            width: size * 0.62,
            height: size * 0.62,
            background:
              state === "error"
                ? "linear-gradient(135deg,#F87171,#8B5CF6)"
                : state === "muted"
                  ? "linear-gradient(135deg,#293550,#1D2842)"
                  : state === "paused"
                    ? "linear-gradient(135deg,#A4AEC4,#8B5CF6)"
                    : "linear-gradient(135deg,#22D3C5,#8B5CF6)",
            opacity: state === "idle" ? 0.72 : 1,
          }}
        />

        {state === "muted" ? (
          <MicOff
            className="absolute z-20 size-3.5 text-[var(--ef-text-secondary)]"
            aria-hidden
          />
        ) : null}
        {state === "error" ? (
          <AlertCircle className="absolute z-20 size-3.5 text-[var(--ef-text)]" aria-hidden />
        ) : null}
      </div>

      {showLabel ? (
        <span className="text-xs font-medium text-[var(--ef-text-secondary)]">
          {STATUS_LABEL[state]}
        </span>
      ) : (
        <span className="sr-only">{STATUS_LABEL[state]}</span>
      )}
    </div>
  );
}
