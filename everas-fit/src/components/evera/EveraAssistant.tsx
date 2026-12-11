"use client";

import { Pause, Play, Volume2, RotateCcw, MicOff } from "lucide-react";
import { EveraAvatar } from "./EveraAvatar";
import { EveraVoiceOrb } from "./EveraVoiceOrb";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { EVERA } from "@/src/content/evera";
import { useEveraVoice } from "@/src/hooks/useEveraVoice";
import { usePrefersReducedMotion } from "@/src/hooks/usePrefersReducedMotion";

type Variant = "compact" | "standard" | "workout";

export function EveraAssistant({
  variant = "compact",
  message,
  exerciseName,
  exerciseImage,
  className = "",
}: {
  variant?: Variant;
  message: string;
  exerciseName?: string;
  exerciseImage?: React.ReactNode;
  className?: string;
}) {
  const {
    state,
    errorMessage,
    prefs,
    speak,
    pause,
    resume,
    repeat,
    setPreferences,
  } = useEveraVoice();
  const reducedMotion = usePrefersReducedMotion();
  const animationsEnabled = prefs.animationsEnabled && !reducedMotion;

  const listen = () => {
    void speak(message);
  };

  if (variant === "compact") {
    return (
      <Card className={`flex items-start gap-3 p-3.5 ${className}`}>
        <EveraAvatar size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold text-[var(--ef-primary)]">{EVERA.name}</p>
            <EveraVoiceOrb
              state={state}
              size={22}
              animationsEnabled={animationsEnabled}
            />
          </div>
          <p className="mt-1 text-sm leading-snug text-[var(--ef-text-secondary)]">{message}</p>
          {errorMessage ? (
            <p className="mt-1 text-xs text-[var(--ef-error)]">{errorMessage}</p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              className="min-h-[36px] px-3 text-xs"
              onClick={listen}
              aria-label="Ascolta il messaggio di Evera"
            >
              <Volume2 className="size-3.5" aria-hidden />
              Ascolta
            </Button>
            {state === "speaking" ? (
              <Button variant="ghost" className="min-h-[36px] px-3 text-xs" onClick={pause}>
                <Pause className="size-3.5" aria-hidden />
                Pausa
              </Button>
            ) : null}
            {state === "paused" ? (
              <Button variant="ghost" className="min-h-[36px] px-3 text-xs" onClick={resume}>
                <Play className="size-3.5" aria-hidden />
                Riprendi
              </Button>
            ) : null}
          </div>
        </div>
      </Card>
    );
  }

  if (variant === "standard") {
    return (
      <Card elevated className={`p-4 ${className}`}>
        <div className="flex items-start gap-4">
          <EveraAvatar size="md" priority />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <div>
                <p className="text-sm font-extrabold text-[var(--ef-text)]">{EVERA.name}</p>
                <p className="text-xs text-[var(--ef-text-secondary)]">{EVERA.role}</p>
              </div>
              <EveraVoiceOrb
                state={state}
                size={36}
                animationsEnabled={animationsEnabled}
                showLabel
              />
            </div>
            <p className="mt-3 text-sm leading-relaxed font-medium text-[var(--ef-text)]">
              {message}
            </p>
            {errorMessage ? (
              <p className="mt-2 text-xs text-[var(--ef-error)]">{errorMessage}</p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={listen}>
                <Volume2 className="size-4" aria-hidden />
                Ascolta Evera
              </Button>
              {state === "speaking" ? (
                <Button variant="ghost" onClick={pause}>
                  <Pause className="size-4" aria-hidden />
                  Pausa
                </Button>
              ) : null}
              {state === "paused" ? (
                <Button variant="ghost" onClick={resume}>
                  <Play className="size-4" aria-hidden />
                  Riprendi
                </Button>
              ) : null}
              <Button variant="ghost" onClick={() => void repeat()} disabled={!message}>
                <RotateCcw className="size-4" aria-hidden />
                Ripeti
              </Button>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  // workout
  return (
    <Card elevated className={`overflow-hidden p-0 ${className}`}>
      {exerciseImage ? (
        <div className="relative aspect-[16/9] w-full bg-[var(--ef-elevated)]">{exerciseImage}</div>
      ) : null}
      <div className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <EveraAvatar size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[var(--ef-primary)]">{EVERA.name}</p>
                {exerciseName ? (
                  <h3 className="text-lg font-extrabold tracking-tight text-[var(--ef-text)]">
                    {exerciseName}
                  </h3>
                ) : null}
              </div>
              <EveraVoiceOrb
                state={state}
                size={40}
                animationsEnabled={animationsEnabled}
                showLabel
              />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ef-text-secondary)]">
              {message}
            </p>
            {errorMessage ? (
              <p className="mt-2 text-xs text-[var(--ef-error)]">{errorMessage}</p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={listen}>
            <Volume2 className="size-4" aria-hidden />
            Ascolta
          </Button>
          {state === "speaking" ? (
            <Button variant="secondary" onClick={pause}>
              <Pause className="size-4" aria-hidden />
              Pausa
            </Button>
          ) : null}
          {state === "paused" ? (
            <Button variant="secondary" onClick={resume}>
              <Play className="size-4" aria-hidden />
              Riprendi
            </Button>
          ) : null}
          <Button variant="ghost" onClick={() => void repeat()}>
            <RotateCcw className="size-4" aria-hidden />
            Ripeti istruzioni
          </Button>
          <Button
            variant="ghost"
            onClick={() => setPreferences({ voiceEnabled: !prefs.voiceEnabled })}
            aria-pressed={!prefs.voiceEnabled}
          >
            <MicOff className="size-4" aria-hidden />
            {prefs.voiceEnabled ? "Mute" : "Riattiva voce"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
