"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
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

export default function AllenamentoPage() {
  const router = useRouter();
  const { settings, updateSettings, stats } = useFitnessData();
  const [mode, setMode] = useState<Mode>("hub");
  const [sessionBoot, setSessionBoot] = useState<SessionBoot>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const start = params.get("start") === "1";
    const resume = params.get("resume") === "1";
    if (start || resume) {
      setSessionBoot(resume ? "resume" : "start");
      setMode("session");
      window.history.replaceState({}, "", "/allenamento");
    }
  }, []);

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
          {/* Band between sticky header and bottom nav; no page scroll during workout. */}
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
                  Prossima sessione guidata da Evera: {preview.sessionName}. La durata
                  stimata include riscaldamento, esercizi, cambi di lato, recuperi e
                  defaticamento.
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
                  <Button
                    onClick={() => {
                      setSessionBoot("start");
                      setMode("session");
                    }}
                  >
                    Inizia riscaldamento
                  </Button>
                  <Button variant="secondary" onClick={() => setMode("settings")}>
                    Personalizza
                  </Button>
                </div>
                <p className="text-xs text-[var(--ef-text-secondary)]">
                  Interrompi se senti dolore o malessere. In caso di dubbi consulta un
                  professionista sanitario.
                </p>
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
