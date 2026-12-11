"use client";

import { RotateCcw, Volume2 } from "lucide-react";
import { Card } from "@/src/components/ui/Card";
import { Button } from "@/src/components/ui/Button";
import { Checkbox } from "@/src/components/ui/Checkbox";
import { Select } from "@/src/components/ui/Select";
import { EveraVoiceOrb } from "./EveraVoiceOrb";
import { EVERA } from "@/src/content/evera";
import { useEveraVoice } from "@/src/hooks/useEveraVoice";
import { usePrefersReducedMotion } from "@/src/hooks/usePrefersReducedMotion";
import {
  EVERA_RATE_PRESETS,
  rateToPreset,
  type EveraRatePreset,
} from "@/src/lib/evera/ratePresets";
import {
  EVERA_VOICE_LANGUAGES,
  ITALIAN_VOICE_MISSING_MESSAGE,
} from "@/src/lib/evera/voice-selection";

const RATE_OPTIONS: Array<{ id: EveraRatePreset; label: string; value: number }> = [
  { id: "slow", label: "Lenta", value: EVERA_RATE_PRESETS.slow },
  { id: "normal", label: "Normale", value: EVERA_RATE_PRESETS.normal },
  { id: "fast", label: "Veloce", value: EVERA_RATE_PRESETS.fast },
];

export function EveraAudioPreferences() {
  const {
    state,
    supported,
    italianVoices,
    hasItalianVoice,
    prefs,
    errorMessage,
    setPreferences,
    resetPreferences,
    speak,
    stop,
  } = useEveraVoice();
  const reducedMotion = usePrefersReducedMotion();

  const languageOptions = EVERA_VOICE_LANGUAGES.map((lang) => ({
    value: lang.code,
    label: lang.available ? lang.label : lang.label,
  }));

  const voiceOptions = [
    { value: "", label: "Automatica (italiana femminile consigliata)" },
    ...italianVoices.map((voice) => ({
      value: voice.voiceURI,
      label: `${voice.name} (${voice.lang})`,
    })),
  ];

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[var(--ef-text)]">
            La tua personal trainer
          </h2>
          <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">
            Preferenze locali del prototipo. In futuro verranno sincronizzate con il profilo.
          </p>
        </div>
        <EveraVoiceOrb
          state={state}
          size={40}
          animationsEnabled={prefs.animationsEnabled && !reducedMotion}
          showLabel
        />
      </div>

      {!supported ? (
        <p className="text-sm text-[var(--ef-error)]">
          La Web Speech API non è disponibile in questo browser. I messaggi restano leggibili in
          testo.
        </p>
      ) : null}
      {supported && !hasItalianVoice ? (
        <p className="text-sm text-[var(--ef-error)]">{ITALIAN_VOICE_MISSING_MESSAGE}</p>
      ) : null}
      {errorMessage ? <p className="text-sm text-[var(--ef-error)]">{errorMessage}</p> : null}

      <Checkbox
        label="Attiva la voce di Evera"
        checked={prefs.voiceEnabled}
        onChange={(event) => {
          setPreferences({ voiceEnabled: event.target.checked });
          if (!event.target.checked) stop();
        }}
      />

      <Select
        label="Lingua della voce"
        value={prefs.language}
        options={languageOptions}
        disabled
        aria-describedby="evera-lang-hint"
        onChange={() => {
          // Reserved for future languages; Italian remains the only active option.
        }}
      />
      <p id="evera-lang-hint" className="-mt-2 text-xs text-[var(--ef-text-secondary)]">
        Per ora è disponibile solo l&apos;italiano. Inglese e francese arriveranno in seguito.
      </p>

      <Select
        label="Voce italiana del dispositivo"
        value={prefs.voiceURI ?? ""}
        options={voiceOptions}
        disabled={!supported || italianVoices.length === 0}
        onChange={(event) =>
          setPreferences({ voiceURI: event.target.value ? event.target.value : null })
        }
      />

      <div className="space-y-2">
        <p className="text-sm font-medium text-[var(--ef-text)]">
          Velocità della voce
        </p>
        <div className="grid grid-cols-3 gap-2">
          {RATE_OPTIONS.map((option) => {
            const active = rateToPreset(prefs.rate) === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setPreferences({ rate: option.value })}
                className={`min-h-[44px] rounded-[999px] border px-2 text-sm font-semibold transition ${
                  active
                    ? "border-[var(--ef-primary)] bg-[rgb(34_211_197_/_16%)] text-[var(--ef-primary)]"
                    : "border-[var(--ef-border)] bg-[var(--ef-elevated)] text-[var(--ef-text)]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[var(--ef-text-secondary)]">
          Non cambia la durata degli esercizi, solo il ritmo della voce.
        </p>
      </div>

      <Checkbox
        label="Battito sonoro durante timer e recupero"
        checked={prefs.metronomeEnabled !== false}
        onChange={(event) =>
          setPreferences({ metronomeEnabled: event.target.checked })
        }
      />

      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-[var(--ef-text)]">
          Volume battito · {Math.round((prefs.metronomeVolume ?? 0.35) * 100)}%
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={prefs.metronomeVolume ?? 0.35}
          disabled={prefs.metronomeEnabled === false}
          onChange={(event) =>
            setPreferences({ metronomeVolume: Number(event.target.value) })
          }
          className="accent-[var(--ef-primary)]"
          aria-label="Volume del battito sonoro"
        />
      </label>

      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-[var(--ef-text)]">
          Tonalità della voce · {prefs.pitch.toFixed(2)}
        </span>
        <input
          type="range"
          min={0.8}
          max={1.3}
          step={0.05}
          value={prefs.pitch}
          onChange={(event) => setPreferences({ pitch: Number(event.target.value) })}
          className="accent-[var(--ef-primary)]"
          aria-label="Tonalità della voce di Evera"
        />
        <span className="text-xs text-[var(--ef-text-secondary)]">
          Valore consigliato 1.05: evita tonalità troppo acute.
        </span>
      </label>

      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-[var(--ef-text)]">
          Volume voce · {Math.round(prefs.volume * 100)}%
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={prefs.volume}
          onChange={(event) => setPreferences({ volume: Number(event.target.value) })}
          className="accent-[var(--ef-primary)]"
          aria-label="Volume della voce di Evera"
        />
      </label>

      <Checkbox
        label="Musica durante gli esercizi"
        checked={prefs.musicEnabled !== false}
        onChange={(event) =>
          setPreferences({ musicEnabled: event.target.checked })
        }
      />

      <label className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-[var(--ef-text)]">
          Volume musica · {Math.round((prefs.musicVolume ?? 0.45) * 100)}%
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={prefs.musicVolume ?? 0.45}
          disabled={prefs.musicEnabled === false}
          onChange={(event) =>
            setPreferences({ musicVolume: Number(event.target.value) })
          }
          className="accent-[var(--ef-primary)]"
          aria-label="Volume della musica di allenamento"
        />
        <span className="text-xs text-[var(--ef-text-secondary)]">
          Indipendente dalla voce. Si abbassa automaticamente quando parla Evera.
        </span>
      </label>

      <Checkbox
        label="Animazioni vocali (orb)"
        checked={prefs.animationsEnabled}
        onChange={(event) => setPreferences({ animationsEnabled: event.target.checked })}
      />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="secondary"
          className="flex-1"
          onClick={() => void speak(EVERA.voicePreview)}
          disabled={!supported || !prefs.voiceEnabled}
        >
          <Volume2 className="size-4" aria-hidden />
          Ascolta anteprima
        </Button>
        <Button
          variant="ghost"
          className="flex-1"
          onClick={() => {
            stop();
            resetPreferences();
          }}
        >
          <RotateCcw className="size-4" aria-hidden />
          Ripristina voce predefinita
        </Button>
      </div>
    </Card>
  );
}
