"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, Flame, Sprout } from "lucide-react";
import { AuthEmailPanel } from "@/src/components/auth/AuthEmailPanel";
import { EveraAvatar } from "@/src/components/evera/EveraAvatar";
import { ReminderPrefsPanel } from "@/src/components/notifications/ReminderPrefsPanel";
import { WeekScheduleEditor } from "@/src/components/profile/WeekScheduleEditor";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { ProgressBar } from "@/src/components/ui/ProgressBar";
import { useDemoSession } from "@/src/hooks/useDemoSession";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { fetchAuthMe, type AuthUser } from "@/src/lib/auth/client";
import { normalizeEmail } from "@/src/lib/email";
import { registerLead } from "@/src/lib/leads/registerLead";
import {
  detectPushSupport,
  syncPushWithServer,
} from "@/src/lib/notifications/pushClient";
import {
  readReminderPrefs,
  writeReminderPrefs,
  type ReminderPrefs,
} from "@/src/lib/notifications/reminderPrefs";
import {
  getNotificationPermission,
  requestNotificationPermission,
} from "@/src/lib/notifications/workoutReminder";
import { resolveNextSessionForProfile } from "@/src/fitness/engine";
import { recommendFitnessLevel } from "@/src/fitness/engine/recommendLevel";
import { createEmptyProfileDraft, finalizeProfile } from "@/src/profile/defaults";
import {
  AGE_BAND_OPTIONS,
  EQUIPMENT_OPTIONS,
  GOAL_OPTIONS,
  LEVEL_OPTIONS,
  LIFE_PHASE_OPTIONS,
  SESSION_DURATION_OPTIONS,
  ageBandLabel,
  goalLabels,
  levelLabel,
  lifePhaseLabel,
  weekdayLabel,
} from "@/src/profile/labels";
import type { PreferredSessionMinutes } from "@/src/profile/types";
import {
  clearOnboardingProgress,
  hasCompletedProfile,
  readOnboardingProgress,
  writeOnboardingProgress,
} from "@/src/profile/onboardingDraft";
import {
  countTrainingDays,
  countWeeklySessions,
  expandWeekSchedule,
} from "@/src/profile/schedule";
import {
  getStayLoggedInPreference,
  setStayLoggedInPreference,
} from "@/src/profile/storage";
import { syncProgramSettingsFromProfile } from "@/src/profile/syncProgramSettings";
import type {
  AgeBand,
  EquipmentId,
  FitnessLevel,
  GoalId,
  LifePhase,
} from "@/src/profile/types";
import type { ProfileDraft } from "@/src/profile/validation";
import {
  normalizeDraftSchedule,
  validateDraftForStep,
} from "@/src/profile/validation";
import { pushLocalToServer } from "@/src/lib/sync/engine";
import { SelectableCard } from "./SelectableCard";

const STEPS = [
  "Registrazione",
  "Verifica email",
  "Età",
  "Fase della vita",
  "Misure",
  "Esperienza",
  "Obiettivi",
  "Attrezzatura",
  "Frequenza e calendario",
  "Livello consigliato",
  "Riepilogo",
] as const;

const EVERA_STEP_MESSAGES = [
  "Come ti chiami e qual è la tua email? Così posso salutarti e creare il tuo account.",
  "Ti ho inviato un codice a 6 cifre. Verifica l’email per proteggere il tuo percorso.",
  "Seleziona la tua fascia d'età. Non determina da sola il livello: è un segnale tra gli altri.",
  "In quale fase della vita ti trovi? È facoltativo. Puoi saltare o cancellare quando vuoi.",
  "Altezza e peso sono facoltativi: aiutano stime e progressi, non decidono da soli l’intensità.",
  "Come ti senti rispetto all’allenamento oggi? Questa esperienza sarà il criterio principale.",
  "Cosa ti motiva di più? Puoi sceglierne più di uno e indicare quello principale.",
  "Cosa hai a disposizione a casa? Adatteremo gli esercizi all'attrezzatura reale.",
  "Giorni, orari e durata della sessione. I promemoria restano facoltativi.",
  "Ho analizzato il tuo profilo. Puoi accettare il livello consigliato o sceglierne un altro.",
  "Ecco il tuo percorso. Ascolta il corpo: in caso di dolore interrompi e consulta un professionista se serve.",
];

const DUMBBELL_PRESETS = [0.5, 1, 1.5, 2, 3, 4, 5];

function loadInitialProgress() {
  const saved = readOnboardingProgress();
  if (saved) return { ...saved, resumed: true as const };
  return {
    step: 0,
    draft: createEmptyProfileDraft(),
    emailVerified: false,
    stayLoggedIn: getStayLoggedInPreference(),
    reminderPrefs: readReminderPrefs(),
    resumed: false as const,
  };
}

export function OnboardingWizard() {
  const router = useRouter();
  const { saveProfile } = useUserProfile();
  const { enterDemo } = useDemoSession();
  const initial = useMemo(() => loadInitialProgress(), []);
  const [step, setStep] = useState(initial.step);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(() => initial.draft);
  const [stayLoggedIn, setStayLoggedIn] = useState(() => initial.stayLoggedIn);
  const [emailVerified, setEmailVerified] = useState(initial.emailVerified);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [reminderPrefs, setReminderPrefs] = useState<ReminderPrefs>(
    () => initial.reminderPrefs,
  );
  const [showResumeBanner, setShowResumeBanner] = useState(initial.resumed);
  const [pushPermission, setPushPermission] = useState(getNotificationPermission);
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [reminderBusy, setReminderBusy] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  const pushSupport = useMemo(() => detectPushSupport(), []);

  const progress = Math.round(((step + 1) / STEPS.length) * 100);

  const summarySchedule = useMemo(() => {
    const week = expandWeekSchedule(draft.schedule);
    return week
      .filter((slot) => slot.sessionsOnDay > 0)
      .map((slot) => {
        const times =
          slot.sessionsOnDay === 2
            ? `${slot.preferredTime} + ${slot.secondaryPreferredTime}`
            : slot.preferredTime;
        return `${weekdayLabel(slot.dayOfWeek)} ${times}`;
      });
  }, [draft.schedule]);

  const levelRecommendation = useMemo(() => {
    const declared = draft.declaredLevel ?? draft.level;
    return recommendFitnessLevel({
      declaredLevel: declared,
      ageBand: draft.ageBand,
      heightCm: draft.heightCm,
      weightKg: draft.weightKg,
      goals: draft.goals,
      primaryGoal: draft.primaryGoal,
      weeklySessions: countWeeklySessions(expandWeekSchedule(draft.schedule)),
      preferredSessionMinutes: draft.preferredSessionMinutes,
    });
  }, [draft]);

  const sessionPreview = useMemo(() => {
    try {
      const previewProfile = finalizeProfile({
        ...draft,
        declaredLevel: draft.declaredLevel ?? draft.level,
      });
      return resolveNextSessionForProfile(previewProfile);
    } catch {
      return null;
    }
  }, [draft]);

  const recommendationSeedRef = useRef<string | null>(null);

  useEffect(() => {
    if (step !== 9) return;
    const key = `${levelRecommendation.declared}:${levelRecommendation.recommended}:${draft.goals.join(",")}`;
    if (recommendationSeedRef.current === key) return;
    recommendationSeedRef.current = key;
    setDraft((current) => ({
      ...current,
      declaredLevel: current.declaredLevel ?? current.level,
      level: levelRecommendation.recommended,
    }));
  }, [step, levelRecommendation, draft.goals]);

  const goToStep = (next: number, historyMode: "push" | "replace" | "none" = "push") => {
    const clamped = Math.max(0, Math.min(STEPS.length - 1, next));
    setStep(clamped);
    if (typeof window === "undefined" || historyMode === "none") return;
    const state = { efOnboarding: true, step: clamped };
    if (historyMode === "replace") {
      window.history.replaceState(state, "", `/onboarding?step=${clamped}`);
    } else {
      window.history.pushState(state, "", `/onboarding?step=${clamped}`);
    }
  };

  // Persist every answer so refresh / accidental exit can resume.
  useEffect(() => {
    writeOnboardingProgress({
      step,
      draft,
      emailVerified,
      stayLoggedIn,
      reminderPrefs,
    });
  }, [step, draft, emailVerified, stayLoggedIn, reminderPrefs]);

  // Browser back/forward stays inside the wizard steps when possible.
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.history.replaceState(
      { efOnboarding: true, step: stepRef.current },
      "",
      `/onboarding?step=${stepRef.current}`,
    );
    const onPop = (event: PopStateEvent) => {
      const state = event.state as { efOnboarding?: boolean; step?: number } | null;
      if (state?.efOnboarding && typeof state.step === "number") {
        setStep(Math.max(0, Math.min(STEPS.length - 1, state.step)));
        return;
      }
      // Left the wizard stack with an incomplete profile → return to resume.
      if (!hasCompletedProfile()) {
        router.replace(`/onboarding?step=${stepRef.current}`);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [router]);

  useEffect(() => {
    void fetchAuthMe().then((auth) => {
      if (!auth.authenticated || !auth.user) return;
      setAuthUser(auth.user);
      setEmailVerified(true);
      setDraft((current) => ({
        ...current,
        email: current.email?.trim() ? current.email : auth.user!.email,
      }));
      // Skip OTP step if session already valid.
      setStep((current) => (current === 1 ? 2 : current));
    });
  }, []);

  const showError = (message: string) => {
    setError(message);
    setSaving(false);
    queueMicrotask(() => {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const onOtpSuccess = (user: AuthUser) => {
    setAuthUser(user);
    setEmailVerified(true);
    setDraft((current) => ({ ...current, email: user.email }));
    setError(null);
    goToStep(2, "push");
  };

  const updateReminderPrefs = (next: ReminderPrefs) => {
    writeReminderPrefs(next);
    setReminderPrefs(next);
  };

  const toggleReminderEnabled = async (enabled: boolean) => {
    setReminderBusy(true);
    setReminderError(null);
    setReminderStatus(null);

    if (enabled) {
      if (!pushSupport.ok && pushSupport.reason === "unsupported") {
        setReminderBusy(false);
        setReminderError(pushSupport.message);
        return;
      }
      if (pushSupport.ok) {
        const perm = await requestNotificationPermission();
        setPushPermission(perm);
        if (perm !== "granted") {
          setReminderBusy(false);
          setReminderError(
            perm === "denied"
              ? "Notifiche non autorizzate. Potrai attivarle dal Profilo dopo l’installazione."
              : "Autorizzazione non concessa. Puoi riprovare dal Profilo in qualsiasi momento.",
          );
          return;
        }
      } else if (pushSupport.reason === "ios_install_required") {
        updateReminderPrefs({ ...reminderPrefs, enabled: true });
        setReminderBusy(false);
        setReminderStatus(
          "Preferenza salvata. Installa EverasFit sulla Home e riapri l’app per attivare i promemoria.",
        );
        return;
      }
    }

    updateReminderPrefs({ ...reminderPrefs, enabled });
    setReminderBusy(false);
    setReminderStatus(
      enabled
        ? "Promemoria attivati: useremo i giorni e gli orari del tuo programma."
        : "Promemoria disattivati. Potrai attivarli dal Profilo.",
    );
  };

  const toggleReminderLead = (lead: number) => {
    const has = reminderPrefs.leadMinutes.includes(lead);
    const leadMinutes = has
      ? reminderPrefs.leadMinutes.filter((n) => n !== lead)
      : [...reminderPrefs.leadMinutes, lead];
    if (!leadMinutes.includes(0)) leadMinutes.unshift(0);
    updateReminderPrefs({
      ...reminderPrefs,
      leadMinutes: [...new Set(leadMinutes)].sort((a, b) => a - b),
    });
  };

  const goNext = () => {
    if (saving) return;

    const normalized = normalizeDraftSchedule(draft);
    if (normalized !== draft) {
      setDraft(normalized);
    }

    const message = validateDraftForStep(step, normalized);
    if (message) {
      showError(message);
      return;
    }
    setError(null);

    if (step === 0) {
      if (emailVerified && authUser) {
        const same =
          normalizeEmail(authUser.email) === normalizeEmail(normalized.email ?? "");
        if (same) {
          goToStep(2, "push");
          return;
        }
      }
      goToStep(1, "push");
      return;
    }

    if (step === 1) {
      if (!emailVerified) {
        showError("Verifica l’email con il codice ricevuto per continuare.");
        return;
      }
      goToStep(2, "push");
      return;
    }

    if (step < STEPS.length - 1) {
      goToStep(step + 1, "push");
      return;
    }

    setSaving(true);
    void (async () => {
      try {
        if (!emailVerified) {
          showError("Verifica l’email prima di completare la registrazione.");
          return;
        }
        setStayLoggedInPreference(stayLoggedIn);
        writeReminderPrefs(reminderPrefs);
        const profile = finalizeProfile(normalized);
        saveProfile(profile);
        syncProgramSettingsFromProfile(profile);
        clearOnboardingProgress();

        void registerLead({
          name: profile.name,
          email: profile.email,
          newsletterOptIn: profile.newsletterOptIn,
          source: "onboarding",
        });

        if (reminderPrefs.enabled) {
          await syncPushWithServer({
            profile,
            prefs: reminderPrefs,
            workoutLabel: `Total Body — ${levelLabel(profile.level)}`,
          });
        }

        await pushLocalToServer();

        enterDemo();
        router.replace("/home");
      } catch (err) {
        showError(
          err instanceof Error
            ? err.message
            : "Non sono riuscita a salvare il profilo. Riprova.",
        );
      }
    })();
  };

  const goBack = () => {
    setError(null);
    // Stay inside the wizard: from age (2) after OTP, go to registration (0), not OTP again.
    if (step === 2 && emailVerified) {
      goToStep(0, "push");
      return;
    }
    if (step <= 0) return;
    // Prefer browser history so Indietro and browser-back stay aligned.
    if (
      typeof window !== "undefined" &&
      window.history.state &&
      (window.history.state as { efOnboarding?: boolean }).efOnboarding
    ) {
      window.history.back();
      return;
    }
    goToStep(step - 1, "replace");
  };

  const toggleEquipment = (item: EquipmentId) => {
    setDraft((current) => {
      const has = current.equipment.items.includes(item);
      let items = has
        ? current.equipment.items.filter((value) => value !== item)
        : [...current.equipment.items, item];

      if (item === "none" && !has) {
        items = ["none"];
      } else if (item !== "none") {
        items = items.filter((value) => value !== "none");
      }

      return {
        ...current,
        equipment: {
          ...current.equipment,
          items,
          dumbbellWeightsKg: items.includes("dumbbells")
            ? current.equipment.dumbbellWeightsKg
            : [],
        },
      };
    });
  };

  const toggleDumbbellWeight = (weight: number) => {
    setDraft((current) => {
      const has = current.equipment.dumbbellWeightsKg.includes(weight);
      const dumbbellWeightsKg = has
        ? current.equipment.dumbbellWeightsKg.filter((value) => value !== weight)
        : [...current.equipment.dumbbellWeightsKg, weight].sort((a, b) => a - b);
      return {
        ...current,
        equipment: { ...current.equipment, dumbbellWeightsKg },
      };
    });
  };

  const toggleGoal = (goal: GoalId) => {
    setDraft((current) => {
      const has = current.goals.includes(goal);
      const goals = has
        ? current.goals.filter((value) => value !== goal)
        : [...current.goals, goal];
      return {
        ...current,
        goals,
        primaryGoal:
          current.primaryGoal && goals.includes(current.primaryGoal)
            ? current.primaryGoal
            : goals.length === 1
              ? goals[0]!
              : current.primaryGoal && !goals.includes(current.primaryGoal)
                ? null
                : current.primaryGoal,
      };
    });
  };

  const hideFooterContinue = step === 1;

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[var(--ef-bg)] text-[var(--ef-text)]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgb(34_211_197_/_18%),transparent_36%),radial-gradient(circle_at_90%_8%,rgb(139_92_246_/_22%),transparent_42%),linear-gradient(180deg,rgb(11_16_38)_0%,rgb(15_22_48)_55%,rgb(11_16_38)_100%)]" />

      <div
        className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5"
        style={{
          paddingTop: "calc(1rem + var(--ef-safe-top))",
          paddingBottom: "calc(1rem + var(--ef-safe-bottom))",
        }}
      >
        <div className="flex items-center gap-3">
          <EveraAvatar size="sm" priority />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--ef-text-secondary)]">
              Passo {step + 1} di {STEPS.length}
            </p>
            <h1 className="truncate text-lg font-extrabold text-[var(--ef-text)]">
              {STEPS[step]}
            </h1>
          </div>
        </div>

        <div className="mt-3">
          <ProgressBar value={progress} />
        </div>

        {showResumeBanner ? (
          <Card className="mt-4 border-[rgb(34_211_197_/_35%)] p-4">
            <p className="text-sm font-semibold text-[var(--ef-primary)]">
              Riprendi la configurazione del tuo profilo
            </p>
            <p className="mt-1 text-xs text-[var(--ef-text-secondary)]">
              Abbiamo recuperato le risposte già inserite. Puoi continuare o tornare indietro
              per modificarle.
            </p>
            <Button
              variant="ghost"
              className="mt-2"
              onClick={() => setShowResumeBanner(false)}
            >
              Continua
            </Button>
          </Card>
        ) : null}

        <Card className="mt-4 p-4">
          <p className="text-sm leading-relaxed text-[var(--ef-text)]">
            {EVERA_STEP_MESSAGES[step]}
          </p>
        </Card>

        <div className="mt-4 flex flex-1 flex-col gap-3">
          {step === 0 ? (
            <div className="flex flex-col gap-3">
              <Input
                label="Il tuo nome"
                placeholder="Es. Marina"
                value={draft.name}
                autoComplete="given-name"
                onChange={(event) =>
                  setDraft((current) => ({ ...current, name: event.target.value }))
                }
              />
              <Input
                label="Email"
                type="email"
                inputMode="email"
                placeholder="es. marina@email.it"
                value={draft.email ?? ""}
                autoComplete="email"
                onChange={(event) =>
                  setDraft((current) => ({ ...current, email: event.target.value }))
                }
                hint="Ti invieremo un codice di verifica. Non dovrai reinserire l’email dopo."
              />
              <label className="flex min-h-[44px] items-start gap-3 rounded-[var(--ef-radius-md)] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-3 py-3 text-sm text-[var(--ef-text)]">
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-[var(--ef-primary)]"
                  checked={Boolean(draft.newsletterOptIn)}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      newsletterOptIn: event.target.checked,
                    }))
                  }
                />
                <span>
                  Voglio ricevere novità e consigli EverasFit via email (puoi disiscriverti
                  quando vuoi).
                </span>
              </label>
              <label className="flex min-h-[44px] items-start gap-3 rounded-[var(--ef-radius-md)] border border-[var(--ef-border)] bg-[var(--ef-elevated)] px-3 py-3 text-sm text-[var(--ef-text)]">
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-[var(--ef-primary)]"
                  checked={stayLoggedIn}
                  onChange={(event) => setStayLoggedIn(event.target.checked)}
                />
                <span>
                  <strong className="font-semibold">Resta connessa</strong> su questo
                  dispositivo. Se disattivi, il profilo resta solo fino alla chiusura del
                  browser.
                </span>
              </label>
              <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                Raccogliamo solo i dati utili a personalizzare allenamenti e account
                (nome, email, preferenze, misure facoltative). Non usiamo peso, altezza o
                BMI come unico criterio di intensità e non forniamo consulenza medica.
                Puoi consultare le bozze di{" "}
                <Link href="/privacy" className="font-semibold text-[var(--ef-primary)]">
                  Informativa privacy
                </Link>{" "}
                e{" "}
                <Link href="/termini" className="font-semibold text-[var(--ef-primary)]">
                  Termini di utilizzo
                </Link>{" "}
                (in attesa di approvazione definitiva: le sezioni [DA CONFERMARE] non sono
                ancora vincolanti).
              </p>
            </div>
          ) : null}

          {step === 1 ? (
            <AuthEmailPanel
              mode="login"
              lockedEmail={normalizeEmail(draft.email ?? "")}
              autoSend
              bootstrap="session"
              title="Verifica la tua email"
              subtitle="Inserisci il codice a 6 cifre inviato all’indirizzo che hai indicato. Così il tuo programma resta collegato al tuo account."
              onSuccess={onOtpSuccess}
              onCancel={() => {
                goToStep(0, "replace");
              }}
            />
          ) : null}

          {step === 2 ? (
            <div className="flex flex-col gap-2">
              {AGE_BAND_OPTIONS.map((option) => (
                <SelectableCard
                  key={option.value}
                  title={option.label}
                  selected={draft.ageBand === option.value}
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      ageBand: option.value as AgeBand,
                    }))
                  }
                />
              ))}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                Domanda facoltativa. Non è una valutazione medica: orienta solo le priorità
                dell&apos;allenamento. Puoi scegliere «Preferisco non rispondere», lasciare
                vuoto e modificare o cancellare in qualsiasi momento dal profilo.
              </p>
              {LIFE_PHASE_OPTIONS.map((option) => (
                <SelectableCard
                  key={option.value}
                  title={option.label}
                  description={option.description}
                  selected={draft.lifePhase === option.value}
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      lifePhase: option.value as Exclude<LifePhase, null>,
                    }))
                  }
                />
              ))}
              <button
                type="button"
                className="mt-1 min-h-[44px] text-left text-sm font-medium text-[var(--ef-text-secondary)] underline-offset-2 hover:underline"
                onClick={() =>
                  setDraft((current) => ({ ...current, lifePhase: null }))
                }
              >
                Salta / cancella risposta
              </button>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="flex flex-col gap-3">
              <Input
                label="Altezza (cm, facoltativa)"
                inputMode="numeric"
                placeholder="Es. 165"
                value={draft.heightCm != null ? String(draft.heightCm) : ""}
                onChange={(event) => {
                  const raw = event.target.value.trim().replace(",", ".");
                  setDraft((current) => ({
                    ...current,
                    heightCm: raw === "" ? null : Number(raw),
                  }));
                }}
                hint="Serve a stime e progressi. Puoi lasciare vuoto."
              />
              <Input
                label="Peso attuale (kg, facoltativo)"
                inputMode="decimal"
                placeholder="Es. 62.5"
                value={draft.weightKg != null ? String(draft.weightKg) : ""}
                onChange={(event) => {
                  const raw = event.target.value.trim().replace(",", ".");
                  setDraft((current) => ({
                    ...current,
                    weightKg: raw === "" ? null : Number(raw),
                  }));
                }}
                hint="Accetta i decimali. Non usiamo peso o BMI come unico criterio di intensità."
              />
              <button
                type="button"
                className="min-h-[44px] text-left text-sm font-medium text-[var(--ef-text-secondary)] underline-offset-2 hover:underline"
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    heightCm: null,
                    weightKg: null,
                  }))
                }
              >
                Preferisco non indicare altezza e peso
              </button>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="flex flex-col gap-2">
              {LEVEL_OPTIONS.map((option) => (
                <SelectableCard
                  key={option.value}
                  title={option.label}
                  description={option.description}
                  icon={
                    option.value === "beginner" ? (
                      <Sprout className="size-4" />
                    ) : option.value === "intermediate" ? (
                      <Activity className="size-4" />
                    ) : (
                      <Flame className="size-4" />
                    )
                  }
                  selected={(draft.declaredLevel ?? draft.level) === option.value}
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      declaredLevel: option.value as FitnessLevel,
                      level: option.value as FitnessLevel,
                    }))
                  }
                />
              ))}
            </div>
          ) : null}

          {step === 6 ? (
            <div className="flex flex-col gap-2">
              {GOAL_OPTIONS.map((option) => (
                <SelectableCard
                  key={option.value}
                  multi
                  title={option.label}
                  selected={draft.goals.includes(option.value)}
                  onClick={() => toggleGoal(option.value)}
                />
              ))}
              {draft.goals.length > 1 ? (
                <div className="mt-2 space-y-2 rounded-[1rem] border border-[var(--ef-border)] p-3">
                  <p className="text-sm font-medium text-[var(--ef-text)]">
                    Obiettivo principale (facoltativo)
                  </p>
                  {draft.goals.map((goal) => (
                    <SelectableCard
                      key={`primary-${goal}`}
                      title={goalLabels([goal])[0] ?? goal}
                      selected={draft.primaryGoal === goal}
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          primaryGoal: current.primaryGoal === goal ? null : goal,
                        }))
                      }
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 7 ? (
            <div className="flex flex-col gap-2">
              {EQUIPMENT_OPTIONS.map((option) => (
                <SelectableCard
                  key={option.value}
                  multi
                  title={option.label}
                  description={option.description}
                  selected={draft.equipment.items.includes(option.value)}
                  onClick={() => toggleEquipment(option.value)}
                />
              ))}
              {draft.equipment.items.includes("dumbbells") ? (
                <div className="mt-2 space-y-2 rounded-[1rem] border border-[var(--ef-border)] p-3">
                  <p className="text-sm font-medium text-[var(--ef-text)]">
                    Pesi manubri disponibili (kg)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DUMBBELL_PRESETS.map((weight) => {
                      const selected = draft.equipment.dumbbellWeightsKg.includes(weight);
                      return (
                        <button
                          key={weight}
                          type="button"
                          onClick={() => toggleDumbbellWeight(weight)}
                          className={`min-h-[40px] rounded-full border px-3 text-sm font-semibold ${
                            selected
                              ? "border-[var(--ef-primary)] bg-[rgb(34_211_197_/_18%)] text-[var(--ef-primary)]"
                              : "border-[var(--ef-border)] text-[var(--ef-text-secondary)]"
                          }`}
                        >
                          {weight}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              {draft.equipment.items.includes("other") ? (
                <Input
                  label="Altra attrezzatura (opzionale)"
                  value={draft.equipment.otherNote}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      equipment: { ...current.equipment, otherNote: event.target.value },
                    }))
                  }
                />
              ) : null}
            </div>
          ) : null}

          {step === 8 ? (
            <div className="flex flex-col gap-4">
              <WeekScheduleEditor
                schedule={draft.schedule}
                level={draft.level}
                onChange={(schedule) => setDraft((current) => ({ ...current, schedule }))}
              />
              <Card className="space-y-3 p-4">
                <p className="text-sm font-semibold text-[var(--ef-text)]">
                  Tempo disponibile per ogni allenamento
                </p>
                <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                  Include riscaldamento, esercizi, cambi di lato, recuperi e defaticamento.
                </p>
                <div className="flex flex-col gap-2">
                  {SESSION_DURATION_OPTIONS.map((option) => (
                    <SelectableCard
                      key={option.value}
                      title={option.label}
                      selected={draft.preferredSessionMinutes === option.value}
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          preferredSessionMinutes: option.value as PreferredSessionMinutes,
                        }))
                      }
                    />
                  ))}
                </div>
                {sessionPreview?.durationFit.noteIt ? (
                  <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                    {sessionPreview.durationFit.noteIt}
                  </p>
                ) : sessionPreview ? (
                  <p className="text-xs text-[var(--ef-text-secondary)]">
                    Anteprima con il livello attuale: circa {sessionPreview.estimatedDurationMin}{" "}
                    minuti.
                  </p>
                ) : null}
              </Card>
              <Card className="space-y-4 p-4">
                <ReminderPrefsPanel
                  prefs={reminderPrefs}
                  permission={pushPermission}
                  support={pushSupport}
                  busy={reminderBusy}
                  status={reminderStatus}
                  error={reminderError}
                  onToggleEnabled={(enabled) => void toggleReminderEnabled(enabled)}
                  onToggleLead={toggleReminderLead}
                />
              </Card>
            </div>
          ) : null}

          {step === 9 ? (
            <div className="flex flex-col gap-3">
              <Card className="space-y-3 p-4 ring-1 ring-[rgb(34_211_197_/_28%)]">
                <p className="text-base font-extrabold tracking-tight text-[var(--ef-text)]">
                  Abbiamo analizzato il tuo profilo. Evera ti consiglia di iniziare con un
                  programma di livello {levelLabel(levelRecommendation.recommended)}.
                </p>
                <ul className="space-y-1.5 text-sm leading-relaxed text-[var(--ef-text-secondary)]">
                  {levelRecommendation.reasons.map((reason) => (
                    <li key={reason}>· {reason}</li>
                  ))}
                </ul>
                {levelRecommendation.differsFromDeclared ? (
                  <p className="text-xs text-[var(--ef-text-secondary)]">
                    Esperienza dichiarata: {levelLabel(levelRecommendation.declared)}. Puoi
                    restare su quella scelta o seguire il consiglio di Evera.
                  </p>
                ) : null}
              </Card>
              <p className="text-sm font-medium text-[var(--ef-text)]">
                Accetta il livello consigliato oppure scegline un altro
              </p>
              {LEVEL_OPTIONS.map((option) => (
                <SelectableCard
                  key={`rec-${option.value}`}
                  title={option.label}
                  description={
                    option.value === levelRecommendation.recommended
                      ? `Consigliato da Evera · ${option.description}`
                      : option.description
                  }
                  icon={
                    option.value === "beginner" ? (
                      <Sprout className="size-4" />
                    ) : option.value === "intermediate" ? (
                      <Activity className="size-4" />
                    ) : (
                      <Flame className="size-4" />
                    )
                  }
                  selected={draft.level === option.value}
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      level: option.value as FitnessLevel,
                    }))
                  }
                />
              ))}
            </div>
          ) : null}

          {step === 10 ? (
            <div className="flex flex-col gap-3">
              <Card className="space-y-2 p-4 ring-1 ring-[rgb(34_211_197_/_28%)]">
                <p className="text-sm font-extrabold text-[var(--ef-text)]">
                  Livello consigliato da Evera:{" "}
                  {levelLabel(levelRecommendation.recommended)}
                </p>
                <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                  {levelRecommendation.reasons[0]}
                  {levelRecommendation.reasons[1]
                    ? ` ${levelRecommendation.reasons[1]}`
                    : ""}
                </p>
                <SummaryRow
                  label="Livello scelto per il programma"
                  value={levelLabel(draft.level)}
                />
                {draft.level !== levelRecommendation.recommended ? (
                  <p className="text-xs text-[var(--ef-text-secondary)]">
                    Hai selezionato manualmente un livello diverso da quello consigliato.
                    Potrai modificarlo in qualsiasi momento dal Profilo.
                  </p>
                ) : (
                  <p className="text-xs text-[var(--ef-text-secondary)]">
                    Hai accettato il livello consigliato. Potrai cambiarlo dal Profilo senza
                    perdere lo storico.
                  </p>
                )}
              </Card>
              <Card className="space-y-3 p-4">
                <SummaryRow label="Nome" value={draft.name.trim()} />
                <SummaryRow label="Email" value={(draft.email ?? "").trim()} />
                <SummaryRow label="Email verificata" value={emailVerified ? "Sì" : "No"} />
                <SummaryRow label="Fascia d'età" value={ageBandLabel(draft.ageBand)} />
                <SummaryRow label="Fase della vita" value={lifePhaseLabel(draft.lifePhase)} />
                <SummaryRow
                  label="Altezza"
                  value={draft.heightCm != null ? `${draft.heightCm} cm` : "Non indicata"}
                />
                <SummaryRow
                  label="Peso"
                  value={draft.weightKg != null ? `${draft.weightKg} kg` : "Non indicato"}
                />
                <SummaryRow
                  label="Esperienza dichiarata"
                  value={levelLabel(draft.declaredLevel ?? draft.level)}
                />
                <SummaryRow label="Obiettivi" value={goalLabels(draft.goals).join(", ")} />
                <SummaryRow
                  label="Obiettivo principale"
                  value={
                    draft.primaryGoal
                      ? goalLabels([draft.primaryGoal]).join(", ")
                      : "—"
                  }
                />
                <SummaryRow
                  label="Durata scelta"
                  value={
                    draft.preferredSessionMinutes
                      ? `${draft.preferredSessionMinutes} min`
                      : "—"
                  }
                />
                {sessionPreview ? (
                  <SummaryRow
                    label="Durata stimata prima sessione"
                    value={`~${sessionPreview.estimatedDurationMin} min`}
                  />
                ) : null}
                {sessionPreview?.durationFit.noteIt ? (
                  <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                    {sessionPreview.durationFit.noteIt}
                  </p>
                ) : null}
                <SummaryRow
                  label="Frequenza"
                  value={`${countTrainingDays(draft.schedule)} giorni · ${countWeeklySessions(draft.schedule)} sessioni / settimana`}
                />
                <SummaryRow label="Calendario" value={summarySchedule.join(" · ") || "—"} />
                <SummaryRow
                  label="Promemoria"
                  value={
                    reminderPrefs.enabled
                      ? `Attivi · ${reminderPrefs.leadMinutes
                          .map((m) => (m === 0 ? "orario" : `${m} min prima`))
                          .join(", ")}`
                      : "Disattivati"
                  }
                />
                <SummaryRow
                  label="Attrezzatura"
                  value={draft.equipment.items
                    .map(
                      (id) =>
                        EQUIPMENT_OPTIONS.find((item) => item.value === id)?.label ?? id,
                    )
                    .join(", ")}
                />
                <p className="pt-1 text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                  Ascolta il corpo: interrompi gli esercizi in caso di dolore o malessere.
                  EverasFit non è uno strumento medico: se hai dubbi, consulta un
                  professionista sanitario.
                </p>
              </Card>
            </div>
          ) : null}

          {error ? (
            <p
              ref={errorRef}
              role="alert"
              className="rounded-[0.75rem] border border-[rgb(248_113_113_/_35%)] bg-[rgb(248_113_113_/_12%)] px-3 py-2 text-sm text-[var(--ef-error)]"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="mt-4 flex gap-2">
          {step > 0 ? (
            <Button
              variant="secondary"
              className="flex-1"
              onClick={goBack}
              disabled={saving}
            >
              Indietro
            </Button>
          ) : null}
          {!hideFooterContinue ? (
            <Button className="flex-1" onClick={goNext} disabled={saving}>
              {saving
                ? "Salvataggio…"
                : step === STEPS.length - 1
                  ? "Inizia il mio programma"
                  : "Continua"}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--ef-text-secondary)]">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-semibold text-[var(--ef-text)]">{value || "—"}</p>
    </div>
  );
}
