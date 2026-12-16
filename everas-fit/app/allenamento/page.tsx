"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/src/components/layout/AppShell";
import { DemoGate } from "@/src/components/layout/DemoGate";
import { GuidedWorkoutSession } from "@/src/components/fitness/GuidedWorkoutSession";
import { ProgramSettingsPanel } from "@/src/components/fitness/ProgramSettingsPanel";
import { Badge } from "@/src/components/ui/Badge";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { ExerciseCard } from "@/src/components/ui/ExerciseCard";
import { buildSessionQueue } from "@/src/fitness/session/buildQueue";
import { useFitnessData } from "@/src/hooks/useFitnessData";
import { it } from "@/src/i18n/it";

type Mode = "hub" | "settings" | "session";
type SessionBoot = "start" | "resume" | null;

function bootFromSearchParams(params: URLSearchParams): {
  mode: Mode;
  boot: SessionBoot;
} {
  if (params.get("resume") === "1") return { mode: "session", boot: "resume" };
  if (params.get("start") === "1") return { mode: "session", boot: "start" };
  return { mode: "hub", boot: null };
}

function AllenamentoPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { settings, updateSettings, stats } = useFitnessData();

  // Read ?start=1 / ?resume=1 via useSearchParams so client navigation from Home
  // actually opens the guided session (SSR-safe useMemo on window.location missed it).
  const urlBoot = useMemo(
    () => bootFromSearchParams(searchParams),
    [searchParams],
  );
  const [mode, setMode] = useState<Mode>(urlBoot.mode);
  const [sessionBoot, setSessionBoot] = useState<SessionBoot>(urlBoot.boot);

  useEffect(() => {
    if (urlBoot.boot == null) return;
    setMode(urlBoot.mode);
    setSessionBoot(urlBoot.boot);
    window.history.replaceState({}, "", "/allenamento");
  }, [urlBoot]);

  useEffect(() => {
    if (mode !== "session") return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mode]);

  const preview = useMemo(() => buildSessionQueue(settings), [settings]);
  const mains = preview.queue.filter((item) => item.block === "main");

  if (mode === "session") {
    return (
      <DemoGate>
        <AppShell>
          <div
            data-workout-stage
            className="fixed inset-x-0 z-20 mx-auto flex h-auto w-full max-w-3xl flex-col overflow-hidden bg-[var(--ef-bg)] px-3 pt-2 sm:px-4 lg:bottom-4 lg:max-w-5xl lg:px-8"
            style={{
              top: "calc(var(--ef-header-height) + var(--ef-safe-top))",
              bottom: "calc(var(--ef-nav-height) + var(--ef-safe-bottom))",
              paddingLeft: "calc(0.75rem + var(--ef-safe-left))",
              paddingRight: "calc(0.75rem + var(--ef-safe-right))",
            }}
          >
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <GuidedWorkoutSession
                autoStart={sessionBoot === "start"}
                autoResume={sessionBoot === "resume"}
                onExit={() => {
                  setSessionBoot(null);
                  setMode("hub");
                  router.push("/home");
                }}
              />
            </div>
          </div>
        </AppShell>
      </DemoGate>
    );
  }

  return (
    <DemoGate>
      <AppShell>
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 lg:max-w-5xl">
          <>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ef-text)]">
                {preview.sessionName}
              </h1>
              <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">
                {preview.sessionIndex != null
                  ? `Ciclo ${preview.prep.levelLabel} · sessione ${preview.prep.sessionNumber}/7`
                  : "Allenamento guidato da Evera"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge tone="primary">{preview.prep.levelLabel}</Badge>
              <Badge tone="violet">
                Sessione {preview.prep.sessionNumber}/7
              </Badge>
              <Badge tone="neutral">
                {preview.preferredMinutes
                  ? `Scelta ${preview.preferredMinutes} min · stimata ~${preview.estimatedMinutes} min`
                  : `~${preview.estimatedMinutes} min`}
              </Badge>
              {preview.gated ? (
                <Badge tone="warning">Progressione moderata dal feedback</Badge>
              ) : null}
            </div>
          </>

          {mode === "hub" ? (
            <>
              <Card className="space-y-3 p-4">
                <p className="text-sm leading-relaxed text-[var(--ef-text)]">
                  Prossima sessione: {preview.sessionName}. Avvia l&apos;allenamento
                  dalla Home per entrare direttamente nella guida di Evera.
                </p>
                {preview.preferredMinutes ? (
                  <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                    Tempo disponibile scelto: {preview.preferredMinutes} min · durata
                    calibrata: circa {preview.estimatedMinutes} min.
                  </p>
                ) : null}
                {preview.durationNote ? (
                  <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                    {preview.durationNote}
                    {preview.durationAlternativeMinutes
                      ? ` Puoi aggiornare la durata dal Profilo (consigliati ${preview.durationAlternativeMinutes} min).`
                      : null}
                  </p>
                ) : null}
                {preview.disclaimer ? (
                  <p className="text-xs text-[var(--ef-text-secondary)]">{preview.disclaimer}</p>
                ) : null}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button onClick={() => router.push("/home")}>
                    Vai alla Home
                  </Button>
                  <Button variant="secondary" onClick={() => setMode("settings")}>
                    Personalizza
                  </Button>
                </div>
                <p className="text-xs text-[var(--ef-text-secondary)]">
                  Storico locale: {stats.completed} sessioni · media completamento{" "}
                  {stats.avgCompletion}%
                </p>
              </Card>

              <Card className="space-y-3 p-4">
                <h2 className="text-base font-semibold text-[var(--ef-text)]">
                  Blocco principale di oggi
                </h2>
                {mains.map((item) => (
                  <ExerciseCard
                    key={`${item.definition.id}-${item.block}`}
                    name={item.definition.nameIt}
                    sets={item.sets}
                    reps={
                      item.reps != null
                        ? String(item.reps)
                        : item.durationSec != null
                          ? `${item.durationSec}s`
                          : "—"
                    }
                    equipment={item.definition.equipment.join(", ")}
                  />
                ))}
              </Card>
            </>
          ) : null}

          {mode === "settings" ? (
            <>
              <ProgramSettingsPanel settings={settings} onChange={updateSettings} />
              <Button variant="secondary" onClick={() => setMode("hub")}>
                Torna al programma
              </Button>
            </>
          ) : null}

          {mode === "hub" ? (
            <p className="text-xs text-[var(--ef-text-secondary)]">{it.workouts.subtitle}</p>
          ) : null}
        </div>
      </AppShell>
    </DemoGate>
  );
}

export default function AllenamentoPage() {
  return (
    <Suspense
      fallback={
        <DemoGate>
          <AppShell>
            <div className="mx-auto w-full max-w-3xl lg:max-w-5xl" />
          </AppShell>
        </DemoGate>
      }
    >
      <AllenamentoPageInner />
    </Suspense>
  );
}
