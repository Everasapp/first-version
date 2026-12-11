"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EveraAvatar } from "@/src/components/evera/EveraAvatar";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { ProgressBar } from "@/src/components/ui/ProgressBar";
import { useDemoSession } from "@/src/hooks/useDemoSession";
import { useUserProfile } from "@/src/hooks/useUserProfile";
import { createEmptyProfileDraft, finalizeProfile } from "@/src/profile/defaults";
import { it } from "@/src/i18n/it";
import { WeekScheduleEditor } from "@/src/components/profile/WeekScheduleEditor";
import {
  AGE_BAND_OPTIONS,
  EQUIPMENT_OPTIONS,
  GOAL_OPTIONS,
  LEVEL_OPTIONS,
  LIFE_PHASE_OPTIONS,
  ageBandLabel,
  goalLabels,
  levelLabel,
  lifePhaseLabel,
  weekdayLabel,
} from "@/src/profile/labels";
import {
  countTrainingDays,
  countWeeklySessions,
  expandWeekSchedule,
} from "@/src/profile/schedule";
import { syncProgramSettingsFromProfile } from "@/src/profile/syncProgramSettings";
import {
  getStayLoggedInPreference,
  setStayLoggedInPreference,
} from "@/src/profile/storage";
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
import { registerLead } from "@/src/lib/leads/registerLead";
import { SelectableCard } from "./SelectableCard";

const STEPS = [
  "Registrazione",
  "Età",
  "Fase della vita",
  "Livello",
  "Frequenza e calendario",
  "Attrezzatura",
  "Obiettivi",
  "Riepilogo",
] as const;

const EVERA_STEP_MESSAGES = [
  "Come ti chiami e qual è la tua email? Così posso salutarti e, se vuoi, tenerti aggiornata.",
  "Seleziona la tua fascia d'età. Non determina il livello: sei tu a scegliere quanto sei preparata.",
  "In quale fase della vita ti trovi? È facoltativo e resta solo su questo dispositivo. Puoi saltare o cancellare quando vuoi.",
  "A che punto ti senti oggi? Scegli il livello con calma: potrai cambiarlo in seguito.",
  "Per ogni giorno scegli riposo, una o due sessioni, con orari indipendenti. Da 1 a 14 sessioni a settimana.",
  "Cosa hai a disposizione a casa? Adatteremo gli esercizi all'attrezzatura reale.",
  "Cosa ti motiva di più in questo periodo? Puoi sceglierne più di uno.",
  "Ecco il tuo percorso. Quando sei pronta, iniziamo insieme.",
];

const DUMBBELL_PRESETS = [0.5, 1, 1.5, 2, 3, 4, 5];

export function OnboardingWizard() {
  const router = useRouter();
  const { saveProfile, hasProfile, profile } = useUserProfile();
  const { enterDemo } = useDemoSession();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(() => createEmptyProfileDraft());
  const [stayLoggedIn, setStayLoggedIn] = useState(() => getStayLoggedInPreference());
  const errorRef = useRef<HTMLParagraphElement>(null);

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

  const showError = (message: string) => {
    setError(message);
    setSaving(false);
    queueMicrotask(() => {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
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

    if (step < STEPS.length - 1) {
      setStep((current) => current + 1);
      return;
    }

    setSaving(true);
    try {
      setStayLoggedInPreference(stayLoggedIn);
      const profile = finalizeProfile(normalized);
      saveProfile(profile);
      syncProgramSettingsFromProfile(profile);
      // Newsletter / contact list (D1). Local profile already saved if this fails.
      void registerLead({
        name: profile.name,
        email: profile.email,
        newsletterOptIn: profile.newsletterOptIn,
        source: "onboarding",
      });
      enterDemo();
      router.replace("/home");
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : "Non sono riuscita a salvare il profilo. Riprova.",
      );
    }
  };

  const goBack = () => {
    setError(null);
    setStep((current) => Math.max(0, current - 1));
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
      return {
        ...current,
        goals: has
          ? current.goals.filter((value) => value !== goal)
          : [...current.goals, goal],
      };
    });
  };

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
                hint="La usiamo per riconoscerti e, solo se acconsenti, per aggiornamenti EverasFit."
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
            </div>
          ) : null}

          {step === 1 ? (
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

          {step === 2 ? (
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

          {step === 3 ? (
            <div className="flex flex-col gap-2">
              {LEVEL_OPTIONS.map((option) => (
                <SelectableCard
                  key={option.value}
                  title={option.label}
                  description={option.description}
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

          {step === 4 ? (
            <WeekScheduleEditor
              schedule={draft.schedule}
              level={draft.level}
              onChange={(schedule) => setDraft((current) => ({ ...current, schedule }))}
            />
          ) : null}

          {step === 5 ? (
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
            </div>
          ) : null}

          {step === 7 ? (
            <Card className="space-y-3 p-4">
              <SummaryRow label="Nome" value={draft.name.trim()} />
              <SummaryRow label="Email" value={(draft.email ?? "").trim()} />
              <SummaryRow
                label="Newsletter"
                value={draft.newsletterOptIn ? "Sì, contattami" : "No"}
              />
              <SummaryRow
                label="Resta connessa"
                value={stayLoggedIn ? "Sì, su questo dispositivo" : "Solo in questa sessione"}
              />
              <SummaryRow label="Fascia d'età" value={ageBandLabel(draft.ageBand)} />
              <SummaryRow label="Fase della vita" value={lifePhaseLabel(draft.lifePhase)} />
              <SummaryRow label="Livello" value={levelLabel(draft.level)} />
              <SummaryRow
                label="Frequenza"
                value={`${countTrainingDays(draft.schedule)} giorni · ${countWeeklySessions(draft.schedule)} sessioni / settimana`}
              />
              <SummaryRow label="Calendario" value={summarySchedule.join(" · ") || "—"} />
              <SummaryRow
                label="Attrezzatura"
                value={draft.equipment.items
                  .map(
                    (id) =>
                      EQUIPMENT_OPTIONS.find((item) => item.value === id)?.label ?? id,
                  )
                  .join(", ")}
              />
              {draft.equipment.dumbbellWeightsKg.length > 0 ? (
                <SummaryRow
                  label="Manubri"
                  value={`${draft.equipment.dumbbellWeightsKg.join(", ")} kg`}
                />
              ) : null}
              <SummaryRow label="Obiettivi" value={goalLabels(draft.goals).join(", ")} />
              <p className="pt-1 text-xs leading-relaxed text-[var(--ef-text-secondary)]">
                Prima di iniziare, ascolta il corpo. EverasFit non è uno strumento medico. Se hai
                dubbi sull&apos;idoneità all&apos;attività fisica, consulta un professionista
                sanitario.
              </p>
            </Card>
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
          <Button className="flex-1" onClick={goNext} disabled={saving}>
            {saving
              ? "Salvataggio…"
              : step === STEPS.length - 1
                ? "Inizia il mio programma"
                : "Continua"}
          </Button>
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
