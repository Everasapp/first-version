"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Dumbbell, Footprints, HeartPulse, Scale } from "lucide-react";
import { PendingSessionCard } from "@/src/components/dashboard/PendingSessionCard";
import { buildFitnessDashboard } from "@/src/fitness/dashboard";
import { formatItalianDate } from "@/src/lib/format";
import { it } from "@/src/i18n/it";
import { Badge } from "@/src/components/ui/Badge";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { SimpleLineChart } from "@/src/components/ui/Chart";
import { Toast } from "@/src/components/ui/Toast";
import { WorkoutCard } from "@/src/components/ui/WorkoutCard";
import { MeasurementCard } from "@/src/components/ui/MeasurementCard";
import { GoalCard } from "@/src/components/dashboard/GoalCard";
import { WorkoutReminderCard } from "@/src/components/dashboard/WorkoutReminderCard";
import { EveraAssistant } from "@/src/components/evera/EveraAssistant";
import { useFitnessData } from "@/src/hooks/useFitnessData";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { useWorkoutReminder } from "@/src/hooks/useWorkoutReminder";
import { getNextSessionIndex, SESSIONS_PER_LEVEL } from "@/src/fitness/engine/rotation";
import { readLevelChangeSuggestion } from "@/src/fitness/levelSuggestion";
import { needsProfileEnrichment } from "@/src/profile/completeness";
import { goalLabels, levelLabel } from "@/src/profile/labels";
import {
  countIncompleteWorkouts,
  discardAllIncompleteWorkoutsEverywhere,
  discardPendingWorkout,
  readPendingActivities,
} from "@/src/lib/persist/interruptedSessions";
import {
  clearLiveSessionSnapshotAsync,
  ensureWorkoutLiveHydrated,
} from "@/src/fitness/session/livePersistence";
import {
  ensureWorkoutHistoryHydrated,
  subscribeFitnessStorage,
} from "@/src/fitness/storage";
import { unlockSessionAudioFromGesture } from "@/src/lib/audio/unlockSessionAudio";
import { everaVoice } from "@/src/lib/evera/voice-service";

export function HomeDashboard() {
  const router = useRouter();
  const now = useMemo(() => new Date(), []);
  const { settings, history, stats } = useFitnessData();
  const { profile } = useUserProfile();
  const [forceKind, setForceKind] = useState<"workout" | "rest" | null>(null);
  const [hasPendingWorkout, setHasPendingWorkout] = useState(false);
  const [discardingIncomplete, setDiscardingIncomplete] = useState(false);
  const [discardToast, setDiscardToast] = useState<string | null>(null);

  const incompleteHistoryCount = useMemo(
    () => countIncompleteWorkouts(history),
    [history],
  );
  const canDiscardIncomplete = hasPendingWorkout || incompleteHistoryCount > 0;

  const refreshPendingWorkout = useCallback(() => {
    ensureWorkoutHistoryHydrated();
    ensureWorkoutLiveHydrated();
    setHasPendingWorkout(
      readPendingActivities().some((item) => item.kind === "workout"),
    );
  }, []);

  useEffect(() => {
    refreshPendingWorkout();
    const unsub = subscribeFitnessStorage(refreshPendingWorkout);
    const onVis = () => {
      if (document.visibilityState === "visible") refreshPendingWorkout();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      unsub();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refreshPendingWorkout]);

  const startWarmup = useCallback(() => {
    // Explicit «Inizia nuovo» / «Inizia allenamento» — never prompt to resume.
    // Await IDB clear so hydrate cannot resurrect a discarded live snapshot.
    void (async () => {
      discardPendingWorkout();
      await clearLiveSessionSnapshotAsync();
      refreshPendingWorkout();
      // Guided session needs voice on; a prior mute left the whole cue chain silent.
      if (!everaVoice.getPreferences().voiceEnabled) {
        everaVoice.setPreferences({ voiceEnabled: true });
      }
      // Unlock speech/music on this tap only — do NOT prime the exercise title here.
      unlockSessionAudioFromGesture();
      router.push("/allenamento?start=1");
    })();
  }, [refreshPendingWorkout, router]);

  const resumeWorkout = useCallback(() => {
    unlockSessionAudioFromGesture();
    router.push("/allenamento?resume=1");
  }, [router]);

  const discardIncompleteSessions = useCallback(async () => {
    if (discardingIncomplete) return;
    const confirmed = window.confirm(
      "Eliminare tutte le sessioni di allenamento incomplete? Non potrai riprenderle. Le sessioni completate restano nello storico.",
    );
    if (!confirmed) return;
    setDiscardingIncomplete(true);
    try {
      const result = await discardAllIncompleteWorkoutsEverywhere();
      refreshPendingWorkout();
      const removed = result.removedIds.length + (result.hadLive ? 1 : 0);
      if (removed === 0 && !result.remoteRemoved) {
        setDiscardToast("Nessuna sessione incompleta da eliminare.");
      } else {
        setDiscardToast("Sessioni incomplete eliminate.");
      }
    } finally {
      setDiscardingIncomplete(false);
    }
  }, [discardingIncomplete, refreshPendingWorkout]);

  const baseline = useMemo(
    () => buildFitnessDashboard(settings, history, now, profile),
    [settings, history, now, profile],
  );

  const data = useMemo(() => {
    const base = buildFitnessDashboard(settings, history, now, profile);
    if (!forceKind || forceKind === base.today.kind) return base;
    return {
      ...base,
      today:
        forceKind === "rest"
          ? {
              kind: "rest" as const,
              title: "Recupero attivo",
              scheduledTime: "-",
              plannedDurationMin: 15,
              muscleGroups: ["Mobilità"],
              optionalLightActivity: "Camminata leggera facoltativa (10-15 min).",
            }
          : {
              kind: "workout" as const,
              title: base.goalLabel,
              scheduledTime: settings.scheduledTime,
              plannedDurationMin: 35,
              muscleGroups: ["Gambe", "Core", "Spalle", "Schiena"],
            },
      motivationalMessage:
        forceKind === "rest"
          ? `${base.userFirstName}, oggi puoi recuperare. Ascolta il corpo.`
          : `${base.userFirstName}, anteprima allenamento: Total Body ${base.level} con guida di Evera.`,
    };
  }, [settings, history, now, forceKind, profile]);

  const reminderPreview = useMemo(() => {
    const sessionIndex = profile
      ? getNextSessionIndex(profile.nextSessionIndexByLevel, profile.level) + 1
      : 1;
    const muscles = data.today.muscleGroups.slice(0, 2);
    const focusLabel =
      muscles.length >= 2
        ? `${muscles[0]} e ${muscles[1]?.toLowerCase()}`
        : muscles[0] ?? data.today.title;
    return {
      levelLabel: data.level,
      sessionLabel: `Sessione ${sessionIndex}/${SESSIONS_PER_LEVEL}`,
      focusLabel,
      durationMin: data.today.plannedDurationMin,
      title: data.today.title,
    };
  }, [data.level, data.today.muscleGroups, data.today.plannedDurationMin, data.today.title, profile]);

  const reminder = useWorkoutReminder(profile, reminderPreview);
  const { setPrompt: setReminderPrompt, snoozeReminder, acceptReminder } = reminder;
  const reminderDeepLinkHandled = useRef(false);

  useEffect(() => {
    const openDue = () => {
      setReminderPrompt({
        kind: "due",
        slot: {
          label: "Allenamento",
          time: data.today.scheduledTime,
          kind: "primary",
        },
        title: reminderPreview.title,
        levelLabel: reminderPreview.levelLabel,
        sessionLabel: reminderPreview.sessionLabel,
        focusLabel: reminderPreview.focusLabel,
        durationMin: reminderPreview.durationMin,
      });
    };

    const onMessage = (event: MessageEvent) => {
      const type = event.data?.type;
      if (type === "EVERASFIT_OPEN_REMINDER") {
        openDue();
        return;
      }
      if (type === "EVERASFIT_REMINDER_START") {
        acceptReminder();
        unlockSessionAudioFromGesture();
        router.push("/allenamento?start=1");
        return;
      }
      if (type === "EVERASFIT_REMINDER_SNOOZE") {
        const minutes = Number(event.data?.minutes);
        if (
          minutes === 10 ||
          minutes === 20 ||
          minutes === 30 ||
          minutes === 40 ||
          minutes === 50 ||
          minutes === 60
        ) {
          snoozeReminder(minutes);
        } else {
          openDue();
        }
      }
    };

    if (!reminderDeepLinkHandled.current && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("reminder") === "1") {
        reminderDeepLinkHandled.current = true;
        window.setTimeout(() => {
          openDue();
          router.replace("/home");
        }, 0);
      }
    }

    if (typeof navigator !== "undefined" && navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener("message", onMessage);
      return () => navigator.serviceWorker.removeEventListener("message", onMessage);
    }
    return undefined;
  }, [
    acceptReminder,
    data.today.scheduledTime,
    reminderPreview,
    router,
    setReminderPrompt,
    snoozeReminder,
  ]);

  const todayLabel = useMemo(() => formatItalianDate(now), [now]);
  const isRestDay = data.today.kind === "rest";
  const plannedIsRest = baseline.today.kind === "rest";
  const hasRealHistory = stats.count > 0;
  const hasProfile = profile != null;
  const levelSuggestion = useMemo(
    () => (profile ? readLevelChangeSuggestion(profile.level) : null),
    [profile, history],
  );

  const activityChoices = (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {hasPendingWorkout ? (
          <>
            <Button
              size="lg"
              variant="primary"
              className="w-full justify-center"
              onClick={resumeWorkout}
            >
              <Dumbbell className="size-5" aria-hidden />
              Riprendi allenamento
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="w-full justify-center"
              onClick={startWarmup}
            >
              Inizia nuovo allenamento
            </Button>
          </>
        ) : (
          <Button
            size="lg"
            variant="primary"
            className="w-full justify-center sm:col-span-1"
            onClick={startWarmup}
          >
            <Dumbbell className="size-5" aria-hidden />
            Inizia allenamento
          </Button>
        )}
        <Button
          size="lg"
          variant="primaryInverse"
          className="w-full justify-center"
          onClick={() => router.push("/camminata")}
        >
          <Footprints className="size-5" aria-hidden />
          Inizia camminata
        </Button>
      </div>
      {canDiscardIncomplete ? (
        <Button
          size="md"
          variant="danger"
          className="w-full justify-center"
          disabled={discardingIncomplete}
          onClick={() => {
            void discardIncompleteSessions();
          }}
        >
          {discardingIncomplete
            ? "Eliminazione…"
            : "Elimina sessioni incomplete"}
        </Button>
      ) : null}
    </div>
  );

  const workoutBlock = (
    <div className="space-y-3">
      {activityChoices}
      {isRestDay ? (
        <Card className="relative overflow-hidden p-4 ring-1 ring-[rgb(34_211_197_/_18%)]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_right,rgb(34_211_197_/_16%),transparent_55%)]" />
          <div className="relative space-y-2">
            <Badge tone="neutral">{it.home.restDay}</Badge>
            <h3 className="text-xl font-extrabold tracking-tight text-[var(--ef-text)] sm:text-2xl">
              {data.today.title}
            </h3>
            <p className="text-sm leading-relaxed text-[var(--ef-text-secondary)]">
              Camminata leggera facoltativa
            </p>
            <p className="text-xs font-medium text-[var(--ef-text-secondary)]">
              Facoltativo · {data.today.plannedDurationMin} min · non obbligatoria
              e indipendente dall&apos;allenamento
            </p>
          </div>
        </Card>
      ) : (
        <>
          <WorkoutCard
            title={data.today.title}
            scheduledTime={data.today.scheduledTime}
            plannedDurationMin={data.today.plannedDurationMin}
            muscleGroups={data.today.muscleGroups}
            level={data.level}
            onStart={hasPendingWorkout ? resumeWorkout : startWarmup}
          />
        </>
      )}
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 lg:max-w-5xl lg:gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-[11px] font-medium text-[var(--ef-text-secondary)]">
          {todayLabel} · {it.home.greeting}, {data.userFirstName}
        </p>
        <Button
          variant="ghost"
          className="shrink-0 px-2 text-xs sm:text-sm"
          onClick={() =>
            setForceKind((current) => {
              if (current === null) return plannedIsRest ? "workout" : "rest";
              return null;
            })
          }
        >
          {forceKind === null
            ? plannedIsRest
              ? "Anteprima allenamento"
              : "Anteprima riposo"
            : "Torna al piano di oggi"}
        </Button>
      </div>

      <PendingSessionCard />

      {/* Hero: Allenamento di oggi — first content priority */}
      {workoutBlock}

      <WorkoutReminderCard
        prompt={reminder.prompt}
        permission={reminder.permission}
        preview={reminderPreview}
        onEnable={() => {
          void reminder.enableReminders();
        }}
        onAccept={() => {
          reminder.acceptReminder();
          unlockSessionAudioFromGesture();
          router.push(
            hasPendingWorkout ? "/allenamento?resume=1" : "/allenamento?start=1",
          );
        }}
        onDismiss={reminder.dismissReminder}
        onSnooze={reminder.snoozeReminder}
        onPreviewDue={() => {
          setReminderPrompt({
            kind: "due",
            slot: {
              label: "Allenamento",
              time: data.today.scheduledTime,
              kind: "primary",
            },
            title: reminderPreview.title,
            levelLabel: reminderPreview.levelLabel,
            sessionLabel: reminderPreview.sessionLabel,
            focusLabel: reminderPreview.focusLabel,
            durationMin: reminderPreview.durationMin,
          });
        }}
      />

      {profile ? (
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="primary">{levelLabel(profile.level)}</Badge>
          {goalLabels(profile.goals)
            .slice(0, 2)
            .map((goal) => (
              <Badge key={goal} tone="violet">
                {goal}
              </Badge>
            ))}
        </div>
      ) : null}

      {profile && needsProfileEnrichment(profile) ? (
        <Card className="space-y-2 p-4 ring-1 ring-[rgb(139_92_246_/_25%)]">
          <p className="text-sm font-semibold text-[var(--ef-text)]">
            Completa il tuo profilo per personalizzare ancora meglio i tuoi allenamenti
          </p>
          <p className="text-xs text-[var(--ef-text-secondary)]">
            Puoi aggiungere peso, altezza o durata preferita senza rifare tutta la
            registrazione.
          </p>
          <Button variant="secondary" onClick={() => router.push("/profilo")}>
            Completa profilo
          </Button>
        </Card>
      ) : null}

      {profile && levelSuggestion ? (
        <Card className="space-y-2 p-4 ring-1 ring-[rgb(34_211_197_/_28%)]">
          <p className="text-sm font-semibold text-[var(--ef-text)]">
            Evera suggerisce il livello {levelLabel(levelSuggestion.suggested)}
          </p>
          <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
            {levelSuggestion.reasonIt} Il cambio non è automatico: decidi tu dal Profilo.
          </p>
          <Button variant="secondary" onClick={() => router.push("/profilo")}>
            Vai al Profilo
          </Button>
        </Card>
      ) : null}

      <EveraAssistant variant="compact" message={data.motivationalMessage} />

      {discardToast ? (
        <Toast tone="success">
          {discardToast}
          <button
            type="button"
            className="ml-2 underline"
            onClick={() => setDiscardToast(null)}
          >
            Chiudi
          </button>
        </Toast>
      ) : null}

      <Toast tone="info">
        {hasProfile
          ? hasRealHistory
            ? "Progressi basati sul tuo storico locale."
            : `Profilo salvato su questo browser. Adaptive Training Engine (${data.level}) attivo in anteprima locale.`
          : it.home.demoBanner}
      </Toast>

      <GoalCard data={data} />

      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-extrabold tracking-tight text-[var(--ef-text)]">
            {it.home.myProgress}
          </h2>
          <button
            type="button"
            className="text-xs font-semibold text-[var(--ef-primary)]"
            onClick={() => router.push("/progressi")}
          >
            {it.home.seeAll}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <MeasurementCard
            tone="cyan"
            icon={<Scale className="size-4" aria-hidden />}
            value={`${data.progressSummary.workoutsCompleted}/${data.progressSummary.workoutsPlannedToDate}`}
            label={hasRealHistory || hasProfile ? "Sessioni sett." : "Sessioni (demo)"}
          />
          <MeasurementCard
            tone="violet"
            icon={<CalendarDays className="size-4" aria-hidden />}
            value={`${data.progressSummary.adherencePercent}%`}
            label={hasRealHistory || hasProfile ? "Aderenza sett." : "Aderenza (demo)"}
          />
          <MeasurementCard
            tone="outline"
            icon={<HeartPulse className="size-4" aria-hidden />}
            value={
              data.progressSummary.totalMinutes != null
                ? `${data.progressSummary.totalMinutes}`
                : data.measurementReminder
                  ? `${data.measurementReminder.dueInDays} gg`
                  : "—"
            }
            label={
              data.progressSummary.totalMinutes != null
                ? "Minuti (tot.)"
                : data.measurementReminder
                  ? "Prossima misura"
                  : "Minuti"
            }
          />
        </div>

        <Card className="p-3 sm:p-4">
          <SimpleLineChart
            points={data.sampleTrend}
            unit="esercizi completati"
            caption={
              hasRealHistory
                ? `Andamento dalle tue sessioni locali Total Body ${data.level}.`
                : "Completa la prima sessione per sostituire i dati dimostrativi."
            }
          />
        </Card>
      </section>
    </div>
  );
}
