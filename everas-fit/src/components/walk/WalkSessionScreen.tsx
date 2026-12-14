"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Footprints,
  Pause,
  Play,
  Square,
  Timer,
  Flame,
  Route,
  Gauge,
  Volume2,
  VolumeX,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Badge } from "@/src/components/ui/Badge";
import {
  formatDistanceKm,
  formatDuration,
  formatSpeedKmh,
} from "@/src/walk/estimates";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { useWalkSession } from "@/src/walk/useWalkSession";

function StatTile({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint?: string | null;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[var(--ef-border)] bg-[var(--ef-elevated)]/60 p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--ef-text-secondary)]">
        {icon}
        {label}
      </div>
      <p className="mt-1.5 text-2xl font-extrabold tabular-nums tracking-tight text-[var(--ef-text)]">
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-[11px] text-[var(--ef-text-secondary)]">{hint}</p>
      ) : null}
    </div>
  );
}

export function WalkSessionScreen() {
  const router = useRouter();
  const { profile } = useUserProfile();
  const walk = useWalkSession({
    heightCm: profile?.heightCm ?? null,
    weightKg: profile?.weightKg ?? null,
  });
  const resumeHandled = useRef(false);

  useEffect(() => {
    if (resumeHandled.current) return;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("resume") === "1" && walk.recoverable && walk.phase === "idle") {
      resumeHandled.current = true;
      walk.resumeRecovered();
      router.replace("/camminata");
    }
  }, [walk, router]);

  const distanceHint =
    walk.stats.distanceSource === "estimated_stride"
      ? "Stima da lunghezza del passo"
      : walk.stats.distanceSource === "gps"
        ? "Misurata con GPS"
        : walk.stats.gpsUnavailable
          ? "Distanza non disponibile"
          : null;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ef-primary)]">
            Camminata
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--ef-text)]">
            Contapassi
          </h1>
        </div>
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--ef-border)] px-3 text-xs font-semibold text-[var(--ef-text-secondary)]"
          onClick={() => walk.setVoiceEnabled(!walk.voiceEnabled)}
          aria-pressed={walk.voiceEnabled}
        >
          {walk.voiceEnabled ? (
            <Volume2 className="size-4" aria-hidden />
          ) : (
            <VolumeX className="size-4" aria-hidden />
          )}
          Evera {walk.voiceEnabled ? "on" : "off"}
        </button>
      </div>

      {walk.recoverable && walk.phase === "idle" ? (
        <Card className="space-y-3 p-4 ring-1 ring-[rgb(251_191_36_/_30%)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#fbbf24]">
            Hai una sessione in sospeso
          </p>
          <p className="text-sm text-[var(--ef-text)]">
            Camminata · {walk.recoverable.steps.toLocaleString("it-IT")} passi ·{" "}
            {formatDuration(Math.floor(walk.recoverable.elapsedActiveMs / 1000))}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={walk.resumeRecovered}>Riprendi attività</Button>
            <Button variant="secondary" onClick={walk.finishPartial}>
              Termina e salva
            </Button>
          </div>
        </Card>
      ) : null}

      {walk.permissionNote ? (
        <Card className="flex gap-2 p-3 text-sm text-[var(--ef-text-secondary)]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#fbbf24]" />
          <p>{walk.permissionNote}</p>
        </Card>
      ) : null}

      {walk.stats.motionInterrupted &&
      (walk.phase === "active" || walk.phase === "paused") ? (
        <Card className="flex gap-2 p-3 text-sm text-[var(--ef-text-secondary)]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#fbbf24]" />
          <p>
            Rilevamento interrotto (schermo bloccato o app in background). I passi
            mancanti non vengono stimati.
          </p>
        </Card>
      ) : null}

      <Card className="relative overflow-hidden p-5 ring-1 ring-[rgb(34_211_197_/_22%)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgb(34_211_197_/_14%),transparent_55%)]" />
        <div className="relative text-center">
          <Badge tone={walk.phase === "active" ? "success" : "neutral"}>
            {walk.phase === "active"
              ? "In corso"
              : walk.phase === "paused"
                ? "In pausa"
                : walk.phase === "summary"
                  ? "Completata"
                  : "Pronta"}
          </Badge>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-[var(--ef-text-secondary)]">
            Passi
          </p>
          <p className="mt-1 text-6xl font-extrabold tabular-nums tracking-tight text-[var(--ef-text)] sm:text-7xl">
            {walk.stats.steps.toLocaleString("it-IT")}
          </p>
          <p className="mt-2 text-lg font-semibold tabular-nums text-[var(--ef-primary)]">
            {formatDuration(walk.stats.durationSec)}
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <StatTile
          label="Distanza"
          value={formatDistanceKm(walk.stats.distanceMeters)}
          hint={distanceHint}
          icon={<Route className="size-3.5" aria-hidden />}
        />
        <StatTile
          label="Calorie"
          value={
            walk.stats.caloriesKcal != null
              ? `${walk.stats.caloriesKcal}`
              : "—"
          }
          hint={walk.stats.caloriesKcal != null ? "Stima" : "Non disponibili"}
          icon={<Flame className="size-3.5" aria-hidden />}
        />
        <StatTile
          label="Velocità media"
          value={formatSpeedKmh(walk.stats.averageSpeedMps)}
          hint={walk.stats.averageSpeedMps == null ? "Serve la distanza" : null}
          icon={<Gauge className="size-3.5" aria-hidden />}
        />
        <StatTile
          label="Tempo"
          value={formatDuration(walk.stats.durationSec)}
          icon={<Timer className="size-3.5" aria-hidden />}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {walk.phase === "idle" || walk.phase === "permission" ? (
          <Button size="lg" className="min-w-[200px]" onClick={() => void walk.start()}>
            <Play className="size-5 fill-current" aria-hidden />
            Avvia camminata
          </Button>
        ) : null}

        {walk.phase === "active" ? (
          <>
            <Button size="lg" variant="secondary" onClick={walk.pause}>
              <Pause className="size-5" aria-hidden />
              Pausa
            </Button>
            <Button size="lg" variant="danger" onClick={walk.finish}>
              <Square className="size-4 fill-current" aria-hidden />
              Termina
            </Button>
          </>
        ) : null}

        {walk.phase === "paused" ? (
          <>
            <Button size="lg" onClick={walk.resume}>
              <Play className="size-5 fill-current" aria-hidden />
              Riprendi
            </Button>
            <Button size="lg" variant="danger" onClick={walk.finish}>
              <Square className="size-4 fill-current" aria-hidden />
              Termina
            </Button>
          </>
        ) : null}

        {walk.phase === "summary" && walk.lastRecord ? (
          <div className="flex w-full flex-col gap-3">
            <Card className="space-y-1 p-4 text-sm text-[var(--ef-text-secondary)]">
              <p className="font-semibold text-[var(--ef-text)]">Salvata nello storico</p>
              <p>
                {walk.lastRecord.steps.toLocaleString("it-IT")} passi ·{" "}
                {formatDuration(walk.lastRecord.durationSec)} ·{" "}
                {formatDistanceKm(walk.lastRecord.distanceMeters)}
                {walk.lastRecord.caloriesKcal != null
                  ? ` · ${walk.lastRecord.caloriesKcal} kcal`
                  : ""}
              </p>
            </Card>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void walk.start()}>
                <Footprints className="size-4" aria-hidden />
                Nuova camminata
              </Button>
              <Button variant="secondary" onClick={() => router.push("/progressi")}>
                Vedi calendario
              </Button>
              <Button variant="ghost" onClick={() => router.push("/home")}>
                Home
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <p className="text-center text-[11px] leading-relaxed text-[var(--ef-text-secondary)]">
        I passi usano i sensori del telefono. Il GPS misura la distanza se
        autorizzato; altrimenti mostriamo una stima. In background il conteggio
        può interrompersi — non inventiamo i passi mancanti.
        {walk.wakeLockSupported
          ? " Se possibile teniamo lo schermo attivo durante la camminata."
          : ""}
      </p>
    </div>
  );
}
