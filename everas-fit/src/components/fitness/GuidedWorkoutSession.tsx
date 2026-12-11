"use client";

import {
  Check,
  Music2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { EveraAvatar } from "@/src/components/evera/EveraAvatar";
import { EveraVoiceOrb } from "@/src/components/evera/EveraVoiceOrb";
import { Badge } from "@/src/components/ui/Badge";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { ProgressBar } from "@/src/components/ui/ProgressBar";
import { getExercise } from "@/src/fitness/catalog/exercises";
import { isContinuousUnilateralHold } from "@/src/fitness/laterality";
import {
  clockSideLabel,
  lateralityForItem,
} from "@/src/fitness/session/sessionLaterality";
import type { EquipmentId, SessionDifficultyRating } from "@/src/fitness/types";
import { useEveraVoice } from "@/src/hooks/useEveraVoice";
import { usePrefersReducedMotion } from "@/src/hooks/usePrefersReducedMotion";
import { useWorkoutSession } from "@/src/fitness/session/useWorkoutSession";
import { useEffect, useMemo, useState } from "react";

function formatClock(totalSec: number) {
  const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const ss = String(totalSec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function phaseLabel(block: "warmup" | "main" | "cooldown") {
  if (block === "warmup") return "Riscaldamento";
  if (block === "cooldown") return "Defaticamento";
  return "Forza";
}

const EQUIPMENT_LABELS: Record<EquipmentId, string> = {
  none: "Corpo libero",
  chair: "Sedia stabile",
  wall: "Parete",
  dumbbells: "Manubri",
  mat: "Tappetino",
  support: "Supporto",
};

const RATING_OPTIONS: Array<{ value: SessionDifficultyRating; label: string }> = [
  { value: "too_easy", label: "Troppo facile" },
  { value: "just_right", label: "Giusto per me" },
  { value: "challenging", label: "Impegnativo" },
  { value: "too_hard", label: "Troppo difficile" },
];

function InfoBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ef-text-secondary)]">
        {title}
      </h3>
      <div className="text-sm leading-relaxed text-[var(--ef-text)]">{children}</div>
    </section>
  );
}

function ConfirmRepsPanel({
  initial,
  onConfirm,
}: {
  initial: number;
  onConfirm: (value: number) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <div className="space-y-2 rounded-[0.75rem] border border-[var(--ef-border)] bg-[var(--ef-elevated)] p-3">
      <p className="text-sm font-medium text-[var(--ef-text)]">
        Quante ripetizioni hai eseguito davvero?
      </p>
      <input
        type="number"
        min={0}
        max={30}
        value={value}
        onChange={(event) => setValue(Number(event.target.value))}
        className="min-h-[44px] w-full rounded-[var(--ef-radius-md)] border border-[var(--ef-border)] bg-[var(--ef-bg)] px-3 text-[var(--ef-text)]"
      />
      <Button
        onClick={() => {
          const fallback = initial;
          onConfirm(Number.isFinite(value) ? value : fallback);
        }}
      >
        <Check className="size-4" aria-hidden />
        Conferma ripetizioni
      </Button>
    </div>
  );
}

export function GuidedWorkoutSession({ onExit }: { onExit: () => void }) {
  const session = useWorkoutSession();
  const { state, prefs, setPreferences } = useEveraVoice();
  const reduced = usePrefersReducedMotion();
  const [rating, setRating] = useState<SessionDifficultyRating | null>(null);
  const [problematic, setProblematic] = useState<string[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);
  const { live, current } = session;

  useEffect(() => {
    if (!live.startedAt || live.phase === "idle" || live.phase === "summary") return;
    const tickElapsed = () => {
      const start = Date.parse(live.startedAt!);
      if (!Number.isFinite(start)) return;
      setElapsedSec(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    };
    tickElapsed();
    const id = window.setInterval(tickElapsed, 1000);
    return () => window.clearInterval(id);
  }, [live.startedAt, live.phase, live.paused]);

  const total = live.queue.length || 1;
  const progress = Math.round(
    ((live.exerciseIndex +
      (live.phase === "summary" || live.phase === "feedback" ? 1 : 0)) /
      total) *
      100,
  );

  const voiceOn = prefs.voiceEnabled !== false;

  const mainExercises = useMemo(
    () =>
      live.queue
        .filter((item) => item.block === "main")
        .map((item) => item.definition),
    [live.queue],
  );

  if (live.phase === "idle") {
    return (
      <Card className="space-y-4 p-4">
        <p className="text-sm text-[var(--ef-text-secondary)]">
          Preparati: Evera ti presenterà la sessione prima di iniziare.
        </p>
        {session.hasInterrupted ? (
          <div className="space-y-2 rounded-[0.75rem] border border-[var(--ef-border)] bg-[var(--ef-elevated)] p-3">
            <p className="text-sm text-[var(--ef-text)]">
              Hai una sessione interrotta. Vuoi riprenderla?
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={session.resumeInterrupted}>Riprendi sessione</Button>
              <Button variant="ghost" onClick={session.discardInterrupted}>
                Scarta e riparti
              </Button>
            </div>
          </div>
        ) : null}
        <Button onClick={session.preparePreferredSession}>
          <Play className="size-4" aria-hidden />
          Prepara allenamento
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => session.prepareSession("primary")}
          >
            Sessione principale
          </Button>
          <Button
            variant="secondary"
            onClick={() => session.prepareSession("secondary_mobility")}
          >
            Sessione leggera (mobilità)
          </Button>
        </div>
        <Button variant="ghost" onClick={onExit}>
          Torna al programma
        </Button>
      </Card>
    );
  }

  if (live.phase === "prep" && live.prep) {
    const prep = live.prep;
    return (
      <Card className="space-y-4 overflow-y-auto p-4">
        <div className="flex items-center gap-3">
          <EveraAvatar size="md" />
          <EveraVoiceOrb
            state={state}
            animationsEnabled={prefs.animationsEnabled && !reduced}
            showLabel
          />
        </div>
        <div>
          <Badge tone="violet">
            Sessione {prep.sessionNumber}/7 · {prep.levelLabel}
          </Badge>
          <h2 className="mt-2 text-xl font-extrabold text-[var(--ef-text)]">
            {prep.sessionName}
          </h2>
          <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">
            Durata stimata ~{prep.estimatedMinutes} min
            {prep.sessionKind === "secondary_mobility"
              ? " · non avanza il ciclo principale"
              : null}
          </p>
        </div>
        <InfoBlock title="Gruppi muscolari">
          <div className="flex flex-wrap gap-1.5">
            {prep.muscleGroups.map((m) => (
              <Badge key={m} tone="primary">
                {m}
              </Badge>
            ))}
          </div>
        </InfoBlock>
        <InfoBlock title="Attrezzatura necessaria">
          <p>{prep.requiredEquipment.join(", ") || "Nessuna / corpo libero"}</p>
        </InfoBlock>
        {prep.suggestedLoads.length > 0 ? (
          <InfoBlock title="Peso consigliato manubri">
            <ul className="list-disc space-y-1 pl-4">
              {prep.suggestedLoads.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </InfoBlock>
        ) : null}
        <InfoBlock title="Accessori facoltativi">
          <p>{prep.optionalAccessories.join(", ")}</p>
        </InfoBlock>
        {prep.equipmentAlternatives.length > 0 ? (
          <InfoBlock title="Alternative senza attrezzo">
            <ul className="list-disc space-y-1 pl-4">
              {prep.equipmentAlternatives.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </InfoBlock>
        ) : null}
        <p className="text-sm leading-relaxed text-[var(--ef-text)]">{live.message}</p>
        <Button onClick={session.confirmReadyStart}>
          Sono pronta, iniziamo!
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            session.abortSession();
            onExit();
          }}
        >
          Annulla
        </Button>
      </Card>
    );
  }

  if (live.phase === "feedback" && live.pendingRecord) {
    const record = live.pendingRecord;
    const completed = record.exercises.filter((e) => !e.skipped && e.completedSets > 0);
    const skipped = record.exercises.filter((e) => e.skipped);
    return (
      <Card className="max-h-full space-y-4 overflow-y-auto p-4">
        <div className="flex items-center gap-3">
          <EveraAvatar size="md" />
          <EveraVoiceOrb
            state={state}
            animationsEnabled={prefs.animationsEnabled && !reduced}
            showLabel
          />
        </div>
        <h2 className="text-xl font-extrabold text-[var(--ef-text)]">
          Come hai trovato questo allenamento?
        </h2>
        <p className="text-sm text-[var(--ef-text-secondary)]">
          {record.sessionName ?? "Sessione"} · {Math.round(record.durationSec / 60)} min ·{" "}
          {record.completionPercent}% completato
        </p>
        <div className="grid gap-2">
          {RATING_OPTIONS.map((option) => (
            <Button
              key={option.value}
              variant={rating === option.value ? "primary" : "secondary"}
              onClick={() => setRating(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
        <InfoBlock title="Esercizi problematici (facoltativo)">
          <div className="flex flex-col gap-2">
            {mainExercises.map((ex) => {
              const checked = problematic.includes(ex.id);
              return (
                <label
                  key={ex.id}
                  className="flex min-h-[44px] items-center gap-2 text-sm text-[var(--ef-text)]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setProblematic((prev) =>
                        checked ? prev.filter((id) => id !== ex.id) : [...prev, ex.id],
                      )
                    }
                  />
                  {ex.nameIt}
                </label>
              );
            })}
          </div>
        </InfoBlock>
        <p className="text-xs text-[var(--ef-text-secondary)]">
          Completati {completed.length} · Saltati {skipped.length}. In caso di dolore non
          proponiamo aumenti di intensità.
        </p>
        <Button
          disabled={!rating}
          onClick={() => {
            if (!rating) return;
            session.submitFeedback({
              rating,
              problematicExerciseIds: problematic,
            });
          }}
        >
          Salva feedback e continua
        </Button>
      </Card>
    );
  }

  if (live.phase === "summary") {
    const record = live.pendingRecord;
    return (
      <Card className="space-y-4 p-4">
        <div className="flex items-center gap-3">
          <EveraAvatar size="md" />
          <EveraVoiceOrb
            state={state}
            animationsEnabled={prefs.animationsEnabled && !reduced}
            showLabel
          />
        </div>
        <h2 className="text-xl font-extrabold text-[var(--ef-text)]">Complimenti</h2>
        <p className="text-sm leading-relaxed text-[var(--ef-text)]">{live.message}</p>
        {record ? (
          <ul className="space-y-1 text-sm text-[var(--ef-text-secondary)]">
            <li>Sessione: {record.sessionName ?? "—"}</li>
            <li>Durata: {Math.round(record.durationSec / 60)} min</li>
            <li>
              Esercizi completati:{" "}
              {record.exercises.filter((e) => !e.skipped && e.completedSets > 0).length}
            </li>
            <li>Esercizi saltati: {record.exercises.filter((e) => e.skipped).length}</li>
            <li>
              Serie totali:{" "}
              {record.exercises.reduce((sum, e) => sum + e.completedSets, 0)}
            </li>
            {live.prep ? (
              <li>
                Ciclo: sessione {live.prep.sessionNumber}/7
                {live.prep.advancesCursor ? "" : " (leggera, ciclo invariato)"}
              </li>
            ) : null}
          </ul>
        ) : null}
        <Button
          onClick={() => {
            session.abortSession();
            onExit();
          }}
        >
          Chiudi
        </Button>
      </Card>
    );
  }

  if (live.phase === "pain") {
    return (
      <Card className="space-y-4 border-[rgb(248_113_113_/_35%)] p-4">
        <p className="text-sm text-[var(--ef-error)]">{live.message}</p>
        <Button variant="danger" onClick={session.endFromPain}>
          Termina sessione
        </Button>
      </Card>
    );
  }

  const muscles = current
    ? [...current.definition.primaryMuscles, ...current.definition.secondaryMuscles]
    : [];
  const equipmentLabels = current
    ? current.definition.equipment.map((id) => EQUIPMENT_LABELS[id] ?? id)
    : [];
  const simplified = current?.definition.simplifiedVariantId
    ? getExercise(current.definition.simplifiedVariantId)
    : null;
  const standing = current?.definition.standingVariantId
    ? getExercise(current.definition.standingVariantId)
    : null;

  const lat = current ? lateralityForItem(current) : null;
  const sequentialSides =
    lat != null &&
    lat.protocol === "unilateral_sequential" &&
    live.sidesTotal > 1;
  const continuousHold =
    lat != null && current != null && isContinuousUnilateralHold(lat.protocol, current);
  const sideClock =
    sequentialSides && lat ? clockSideLabel(lat, live.sideIndex) : null;
  const sideDetail =
    sequentialSides && lat
      ? live.sideIndex === 0
        ? lat.sideLabels.first
        : lat.sideLabels.second
      : null;

  const musicOn = prefs.musicEnabled !== false;
  const musicVolume = prefs.musicVolume ?? 0.45;

  const phaseMetric = (() => {
    if (!current) return { label: "Timer", value: "—" };
    if (live.phase === "rest") {
      return { label: "Recupero", value: formatClock(live.restRemainingSec) };
    }
    if (live.phase === "side_switch") {
      return {
        label: "Cambio lato",
        value: formatClock(live.sideSwitchRemainingSec),
      };
    }
    if (live.phase === "countdown") {
      return { label: "Countdown", value: String(live.countdownValue) };
    }
    if (current.reps) {
      return {
        label: "Ripetizioni",
        value: `${live.spokenRep}/${current.reps}`,
      };
    }
    if (continuousHold && sideClock) {
      return {
        label: `Tenuta · ${sideClock}`,
        value: formatClock(live.holdRemainingSec),
      };
    }
    return { label: "Tenuta", value: formatClock(live.holdRemainingSec) };
  })();

  const showPhaseCountdown =
    live.phase === "rest" ||
    live.phase === "side_switch" ||
    live.phase === "countdown" ||
    live.phase === "active_hold" ||
    (live.phase === "active_reps" && Boolean(current?.reps));

  const metronomeOn = prefs.metronomeEnabled !== false;
  const showRestBeat =
    (live.phase === "rest" ||
      live.phase === "side_switch" ||
      live.phase === "active_hold" ||
      live.phase === "active_reps") &&
    !live.paused &&
    metronomeOn;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {/* Compact sticky chrome only — image + metrics scroll with content */}
      <div className="shrink-0 space-y-1.5 border-b border-[var(--ef-border)] bg-[var(--ef-bg)] px-0.5 pb-2 pt-[env(safe-area-inset-top,0px)]">
        <ProgressBar value={progress} label={`Sessione · ${progress}% · ${formatClock(elapsedSec)}`} />

        <div className="flex items-center gap-2">
          <EveraAvatar size="sm" priority />
          <EveraVoiceOrb
            state={state}
            size={28}
            animationsEnabled={prefs.animationsEnabled && !reduced}
            showLabel
          />
          {live.paused ? <Badge tone="warning">In pausa</Badge> : null}
          {sideClock ? (
            <Badge tone="primary" className="max-w-[48%] truncate">
              {sideClock}
              {sideDetail ? ` · ${sideDetail}` : ""}
              {continuousHold ? "" : ` · ${live.sideIndex + 1}/${live.sidesTotal}`}
            </Badge>
          ) : null}
          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label={musicOn ? "Disattiva musica" : "Attiva musica"}
              onClick={() => setPreferences({ musicEnabled: !musicOn })}
            >
              {musicOn ? <Music2 className="size-4" /> : <VolumeX className="size-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-9"
              aria-label={voiceOn ? "Disattiva voce Evera" : "Attiva voce Evera"}
              onClick={() => setPreferences({ voiceEnabled: !voiceOn })}
            >
              {voiceOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </Button>
          </div>
        </div>
        {musicOn ? (
          <label className="flex items-center gap-2 px-0.5 text-xs text-[var(--ef-text-secondary)]">
            <span className="shrink-0">Musica</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={musicVolume}
              onChange={(event) =>
                setPreferences({ musicVolume: Number(event.target.value) })
              }
              className="h-1.5 w-full accent-[var(--ef-primary)]"
              aria-label="Volume musica allenamento"
            />
            <span className="w-8 shrink-0 text-right tabular-nums">
              {Math.round(musicVolume * 100)}
            </span>
          </label>
        ) : null}

        <div className="flex flex-wrap gap-1.5 [&_button]:min-h-[36px] [&_button]:gap-1 [&_button]:px-2.5 [&_button]:py-1.5 [&_button]:text-xs [&_svg]:size-3.5">
          {live.phase === "welcome" ? (
            <Button onClick={session.continueAfterWelcome}>Continua al riscaldamento</Button>
          ) : null}
          {live.phase === "exercise_intro" || live.phase === "exercise_explain" ? (
            <Button
              variant="secondary"
              onClick={() => {
                void session.startCountdown();
              }}
            >
              Salta intro · countdown
            </Button>
          ) : null}

          <Button variant="secondary" onClick={session.togglePause}>
            {live.paused ? <Play /> : <Pause />}
            {live.paused ? "Riprendi" : "Pausa"}
          </Button>
          <Button variant="ghost" onClick={session.repeatInstructions}>
            <RotateCcw />
            Ripeti
          </Button>
          {sequentialSides &&
          (live.phase === "active_hold" ||
            live.phase === "active_reps" ||
            live.phase === "side_switch" ||
            live.phase === "countdown") ? (
            <Button variant="ghost" onClick={session.skipSide}>
              <SkipForward />
              Salta lato
            </Button>
          ) : null}
          <Button variant="ghost" onClick={session.skipExercise}>
            <SkipForward />
            Salta
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              session.abortSession();
              onExit();
            }}
          >
            <Square />
            Esci
          </Button>
        </div>

        {live.phase === "confirm_reps" ? (
          <ConfirmRepsPanel
            key={`${live.exerciseIndex}-${live.setIndex}-${live.sideIndex}`}
            initial={live.confirmedReps ?? current?.reps ?? 0}
            onConfirm={(value) => session.confirmReps(value)}
          />
        ) : null}

        {live.phase === "adjust" ? (
          <div className="space-y-2 rounded-[0.75rem] border border-[var(--ef-border)] bg-[var(--ef-elevated)] p-3">
            <p className="text-sm text-[var(--ef-text)]">{live.message}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                onClick={() =>
                  session.applyAdjustment({
                    reps: Math.max(6, (current?.reps ?? 8) - 2),
                  })
                }
              >
                Meno ripetizioni
              </Button>
              <Button variant="secondary" onClick={() => session.applyAdjustment({ sets: 1 })}>
                Solo 1 serie
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  session.applyAdjustment({
                    restSec: Math.min(120, (current?.restSec ?? 75) + 15),
                  })
                }
              >
                Più recupero
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  session.applyAdjustment({
                    loadKg:
                      current?.loadKg != null
                        ? Math.max(0.5, current.loadKg - 0.5)
                        : null,
                  })
                }
              >
                Meno carico
              </Button>
            </div>
            <Button variant="ghost" onClick={() => session.applyAdjustment({ skip: true })}>
              Salta esercizio
            </Button>
          </div>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-0.5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom,0px))] [-webkit-overflow-scrolling:touch]">
        <div className="space-y-4 pb-8">
          {current ? (
            <>
              <div className="mx-auto w-full rounded-[1rem] border border-[var(--ef-border)] bg-[rgb(15_22_48)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={current.definition.imageKey}
                  src={current.definition.imagePath}
                  alt={`Dimostrazione: ${current.definition.nameIt}`}
                  className="block h-auto w-full object-contain object-center"
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  draggable={false}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="violet">{phaseLabel(current.block)}</Badge>
                <h2 className="min-w-0 flex-1 truncate text-base font-extrabold tracking-tight text-[var(--ef-text)] sm:text-lg">
                  {current.definition.nameIt}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-center sm:grid-cols-4">
                <div className="min-w-0 rounded-[0.75rem] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-1.5 py-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ef-text)]">
                    Sessione
                  </p>
                  <p className="mt-0.5 truncate text-base font-extrabold tabular-nums tracking-tight text-[var(--ef-primary)]">
                    {formatClock(elapsedSec)}
                  </p>
                </div>
                <div className="min-w-0 rounded-[0.75rem] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-1.5 py-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ef-text)]">
                    Serie
                  </p>
                  <p className="mt-0.5 truncate text-base font-extrabold tabular-nums tracking-tight text-[var(--ef-primary)]">
                    {live.setIndex + 1}/{current.sets}
                  </p>
                </div>
                <div className="min-w-0 rounded-[0.75rem] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-1.5 py-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ef-text)]">
                    {phaseMetric.label}
                  </p>
                  <p className="mt-0.5 truncate text-base font-extrabold tabular-nums tracking-tight text-[var(--ef-primary)]">
                    {phaseMetric.value}
                  </p>
                </div>
                <div className="min-w-0 rounded-[0.75rem] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-1.5 py-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ef-text)]">
                    {sequentialSides ? "Lato" : "Carico"}
                  </p>
                  <p className="mt-0.5 truncate text-sm font-semibold tracking-tight text-[var(--ef-text)]">
                    {sequentialSides && sideClock
                      ? sideClock
                      : sequentialSides
                      ? `${live.sideIndex + 1}/${live.sidesTotal}`
                      : current.loadKg != null
                        ? `${current.loadKg} kg`
                        : "Libero"}
                  </p>
                </div>
              </div>

              {showPhaseCountdown && current.reps && live.phase === "active_reps" ? (
                <p className="text-center text-xs text-[var(--ef-text-secondary)]">
                  Tempo di lavoro in corso · battito metronomo attivo
                </p>
              ) : null}

              {showRestBeat ? (
                <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--ef-primary)]">
                  <Volume2 className="size-3.5" aria-hidden />
                  Battito sonoro ogni secondo
                </p>
              ) : null}
            </>
          ) : null}

          {live.message ? (
            <InfoBlock title="Messaggio di Evera">
              <p>{live.message}</p>
            </InfoBlock>
          ) : null}

          {current ? (
            <>
              <InfoBlock title="Descrizione">
                <p>{current.definition.description}</p>
              </InfoBlock>

              <InfoBlock title="Posizione iniziale">
                <p>{current.definition.startingPosition}</p>
              </InfoBlock>

              <InfoBlock title="Esecuzione">
                <ol className="list-decimal space-y-1 pl-4">
                  {current.definition.executionSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </InfoBlock>

              <InfoBlock title="Respirazione">
                <p>{current.definition.breathing}</p>
              </InfoBlock>

              <InfoBlock title="Attrezzatura">
                <p>{equipmentLabels.join(", ") || "Nessuna"}</p>
              </InfoBlock>

              <InfoBlock title="Gruppi muscolari">
                <div className="flex flex-wrap gap-1.5">
                  {muscles.map((muscle) => (
                    <Badge key={muscle} tone="primary">
                      {muscle}
                    </Badge>
                  ))}
                </div>
              </InfoBlock>

              {simplified || standing ? (
                <InfoBlock title="Varianti">
                  <ul className="list-disc space-y-1 pl-4">
                    {simplified ? (
                      <li>Semplificata: {simplified.nameIt}</li>
                    ) : null}
                    {standing ? <li>In piedi / seduta: {standing.nameIt}</li> : null}
                  </ul>
                </InfoBlock>
              ) : null}

              {current.definition.commonMistakes.length > 0 ? (
                <InfoBlock title="Errori comuni">
                  <ul className="list-disc space-y-1 pl-4">
                    {current.definition.commonMistakes.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </InfoBlock>
              ) : null}

              {(current.definition.safetyNotes?.length ||
                current.definition.motorLimitations.length) > 0 ? (
                <InfoBlock title="Indicazioni di sicurezza">
                  <ul className="list-disc space-y-1 pl-4">
                    {(
                      current.definition.safetyNotes?.length
                        ? current.definition.safetyNotes
                        : current.definition.motorLimitations
                    ).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-[var(--ef-text-secondary)]">
                    In caso di dolore, interrompi subito l&apos;esercizio. EverasFit non è uno
                    strumento medico.
                  </p>
                </InfoBlock>
              ) : null}

              <InfoBlock title="Dettagli">
                <p>
                  Tempo: {current.definition.tempo}
                  {current.restSec ? ` · Recupero ${current.restSec}s` : null}
                </p>
              </InfoBlock>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
