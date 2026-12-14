"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { SelectableCard } from "@/src/components/onboarding/SelectableCard";
import { WeekScheduleEditor } from "@/src/components/profile/WeekScheduleEditor";
import {
  AGE_BAND_OPTIONS,
  EQUIPMENT_OPTIONS,
  GOAL_OPTIONS,
  LEVEL_OPTIONS,
  LIFE_PHASE_OPTIONS,
  SESSION_DURATION_OPTIONS,
  levelLabel,
} from "@/src/profile/labels";
import { expandWeekSchedule } from "@/src/profile/schedule";
import { syncProgramSettingsFromProfile } from "@/src/profile/syncProgramSettings";
import type {
  AgeBand,
  EquipmentId,
  FitnessLevel,
  GoalId,
  LifePhase,
  PreferredSessionMinutes,
  UserProfile,
} from "@/src/profile/types";
import {
  normalizeDraftSchedule,
  validateProfileComplete,
} from "@/src/profile/validation";
import { finalizeProfile } from "@/src/profile/defaults";
import { registerLead } from "@/src/lib/leads/registerLead";
import { syncPushWithServer } from "@/src/lib/notifications/pushClient";
import { readReminderPrefs } from "@/src/lib/notifications/reminderPrefs";

const DUMBBELL_PRESETS = [0.5, 1, 1.5, 2, 3, 4, 5];

type Props = {
  profile: UserProfile;
  onSave: (profile: UserProfile) => UserProfile | void;
};

function snapshotComparable(profile: UserProfile) {
  return JSON.stringify({
    name: profile.name,
    email: profile.email,
    newsletterOptIn: profile.newsletterOptIn,
    ageBand: profile.ageBand,
    level: profile.level,
    lifePhase: profile.lifePhase,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    preferredSessionMinutes: profile.preferredSessionMinutes,
    schedule: expandWeekSchedule(profile.schedule),
    equipment: profile.equipment,
    goals: [...profile.goals].sort(),
    primaryGoal: profile.primaryGoal,
  });
}

function affectsProgram(a: UserProfile, b: UserProfile) {
  return (
    a.level !== b.level ||
    JSON.stringify([...a.goals].sort()) !== JSON.stringify([...b.goals].sort()) ||
    a.primaryGoal !== b.primaryGoal ||
    a.preferredSessionMinutes !== b.preferredSessionMinutes ||
    JSON.stringify(a.equipment) !== JSON.stringify(b.equipment) ||
    JSON.stringify(expandWeekSchedule(a.schedule)) !==
      JSON.stringify(expandWeekSchedule(b.schedule))
  );
}

export function ProfileEditor({ profile, onSave }: Props) {
  const [draft, setDraft] = useState(() => ({
    ...profile,
    schedule: expandWeekSchedule(profile.schedule),
  }));
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(
    () => snapshotComparable(draft as UserProfile) !== snapshotComparable(profile),
    [draft, profile],
  );

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const save = () => {
    const normalized = normalizeDraftSchedule(draft);
    const validation = validateProfileComplete(normalized);
    if (validation) {
      setError(validation);
      setMessage(null);
      return;
    }
    if (affectsProgram(profile, normalized as UserProfile)) {
      const ok = window.confirm(
        "Queste modifiche aggiornano gli allenamenti futuri (serie, ripetizioni, intensità e recuperi). Lo storico e i progressi restano salvati. Una sessione già in corso non viene interrotta. Continuare?",
      );
      if (!ok) return;
    }
    setSaving(true);
    try {
      const next = finalizeProfile({
        ...normalized,
        id: profile.id,
        createdAt: profile.createdAt,
        declaredLevel: profile.declaredLevel ?? normalized.declaredLevel,
        nextSessionIndexByLevel: profile.nextSessionIndexByLevel,
        // Keep an in-progress pointer; do not cancel or rewrite a live session.
        interruptedSession: profile.interruptedSession,
      });
      const saved = onSave(next) ?? next;
      syncProgramSettingsFromProfile(saved);
      void registerLead({
        name: saved.name,
        email: saved.email,
        newsletterOptIn: saved.newsletterOptIn,
        source: "profile",
      });
      const reminderPrefs = readReminderPrefs();
      if (reminderPrefs.enabled) {
        void syncPushWithServer({
          profile: saved,
          prefs: reminderPrefs,
          workoutLabel: `Total Body — ${levelLabel(saved.level)}`,
        });
      }
      setError(null);
      setMessage("Profilo salvato: livello e calendario aggiornati su questo dispositivo.");
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    setDraft({
      ...profile,
      schedule: expandWeekSchedule(profile.schedule),
    });
    setError(null);
    setMessage(null);
  };

  return (
    <div className="space-y-4 pb-24">
      <Card className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-[var(--ef-text)]">Dati personali</h2>
        <Input
          label="Nome"
          value={draft.name}
          onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
        />
        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={draft.email ?? ""}
          onChange={(event) =>
            setDraft((current) => ({ ...current, email: event.target.value }))
          }
        />
        <label className="flex min-h-[44px] items-start gap-3 text-sm text-[var(--ef-text)]">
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
          <span>Voglio ricevere novità EverasFit via email.</span>
        </label>

        <div className="space-y-2">
          <p className="text-sm font-medium text-[var(--ef-text)]">Fascia d&apos;età</p>
          {AGE_BAND_OPTIONS.map((option) => (
            <SelectableCard
              key={option.value}
              title={option.label}
              selected={draft.ageBand === option.value}
              onClick={() =>
                setDraft((current) => ({ ...current, ageBand: option.value as AgeBand }))
              }
            />
          ))}
        </div>

        <Input
          label="Altezza (cm, facoltativa)"
          inputMode="numeric"
          value={draft.heightCm != null ? String(draft.heightCm) : ""}
          onChange={(event) => {
            const raw = event.target.value.trim().replace(",", ".");
            setDraft((current) => ({
              ...current,
              heightCm: raw === "" ? null : Number(raw),
            }));
          }}
        />
        <Input
          label="Peso (kg, facoltativo)"
          inputMode="decimal"
          value={draft.weightKg != null ? String(draft.weightKg) : ""}
          onChange={(event) => {
            const raw = event.target.value.trim().replace(",", ".");
            setDraft((current) => ({
              ...current,
              weightKg: raw === "" ? null : Number(raw),
            }));
          }}
        />

        <div className="space-y-2">
          <p className="text-sm font-medium text-[var(--ef-text)]">
            Livello di allenamento
          </p>
          <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
            Puoi cambiarlo in qualsiasi momento. I prossimi allenamenti si adattano (serie,
            ripetizioni, intensità, recuperi). Storico, progressi e una sessione già avviata
            restano invariati: non rifai l&apos;onboarding.
          </p>
          {draft.declaredLevel ? (
            <p className="text-xs text-[var(--ef-text-secondary)]">
              Esperienza dichiarata in registrazione: {levelLabel(draft.declaredLevel)}.
            </p>
          ) : null}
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
          <p className="text-xs text-[var(--ef-text-secondary)]">
            Dopo aver scelto il livello, premi Salva per aggiornare il programma futuro.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium text-[var(--ef-text)]">
            Fase della vita (facoltativo)
          </p>
          <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
            Orientamento sulle priorità di allenamento, non una valutazione medica. Resta solo
            su questo dispositivo; puoi cancellarlo in qualsiasi momento.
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
            className="min-h-[44px] text-left text-sm font-medium text-[var(--ef-text-secondary)] underline-offset-2 hover:underline"
            onClick={() => setDraft((current) => ({ ...current, lifePhase: null }))}
          >
            Cancella risposta
          </button>
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-[var(--ef-text)]">Frequenza e calendario</h2>
        <p className="text-sm text-[var(--ef-text-secondary)]">
          Per ogni giorno: riposo, una o due sessioni (max 14 a settimana). Dopo le modifiche
          premi Salva per aggiornare Home e Allenamento.
        </p>
        <WeekScheduleEditor
          schedule={draft.schedule}
          level={draft.level}
          onChange={(schedule) => setDraft((current) => ({ ...current, schedule }))}
        />
        <div className="space-y-2">
          <p className="text-sm font-medium text-[var(--ef-text)]">
            Tempo disponibile per sessione
          </p>
          <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
            Il programma include riscaldamento, esercizi, cambi di lato, recuperi e
            defaticamento entro il tempo scelto. Se non è sostenibile in sicurezza, Evera
            propone una durata alternativa.
          </p>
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
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-[var(--ef-text)]">Attrezzatura</h2>
        {EQUIPMENT_OPTIONS.map((option) => (
          <SelectableCard
            key={option.value}
            multi
            title={option.label}
            description={option.description}
            selected={draft.equipment.items.includes(option.value)}
            onClick={() =>
              setDraft((current) => {
                const has = current.equipment.items.includes(option.value);
                let items = has
                  ? current.equipment.items.filter((value) => value !== option.value)
                  : [...current.equipment.items, option.value];
                if (option.value === "none" && !has) items = ["none"];
                else if (option.value !== "none") {
                  items = items.filter((value) => value !== "none");
                }
                return {
                  ...current,
                  equipment: {
                    ...current.equipment,
                    items: items as EquipmentId[],
                    dumbbellWeightsKg: items.includes("dumbbells")
                      ? current.equipment.dumbbellWeightsKg
                      : [],
                  },
                };
              })
            }
          />
        ))}
        {draft.equipment.items.includes("dumbbells") ? (
          <div className="flex flex-wrap gap-2">
            {DUMBBELL_PRESETS.map((weight) => {
              const selected = draft.equipment.dumbbellWeightsKg.includes(weight);
              return (
                <button
                  key={weight}
                  type="button"
                  onClick={() =>
                    setDraft((current) => {
                      const has = current.equipment.dumbbellWeightsKg.includes(weight);
                      const dumbbellWeightsKg = has
                        ? current.equipment.dumbbellWeightsKg.filter((value) => value !== weight)
                        : [...current.equipment.dumbbellWeightsKg, weight].sort(
                            (a, b) => a - b,
                          );
                      return {
                        ...current,
                        equipment: { ...current.equipment, dumbbellWeightsKg },
                      };
                    })
                  }
                  className={`min-h-[40px] rounded-full border px-3 text-sm font-semibold ${
                    selected
                      ? "border-[var(--ef-primary)] bg-[rgb(34_211_197_/_18%)] text-[var(--ef-primary)]"
                      : "border-[var(--ef-border)] text-[var(--ef-text-secondary)]"
                  }`}
                >
                  {weight} kg
                </button>
              );
            })}
          </div>
        ) : null}
      </Card>

      <Card className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-[var(--ef-text)]">Obiettivi</h2>
        {GOAL_OPTIONS.map((option) => (
          <SelectableCard
            key={option.value}
            multi
            title={option.label}
            selected={draft.goals.includes(option.value)}
            onClick={() =>
              setDraft((current) => {
                const has = current.goals.includes(option.value);
                const goals = has
                  ? current.goals.filter((value) => value !== option.value)
                  : [...current.goals, option.value as GoalId];
                return {
                  ...current,
                  goals,
                  primaryGoal:
                    current.primaryGoal && goals.includes(current.primaryGoal)
                      ? current.primaryGoal
                      : goals[0] ?? null,
                };
              })
            }
          />
        ))}
        {draft.goals.length > 1 ? (
          <div className="space-y-2 rounded-[1rem] border border-[var(--ef-border)] p-3">
            <p className="text-sm font-medium text-[var(--ef-text)]">
              Obiettivo principale (facoltativo)
            </p>
            {draft.goals.map((goal) => (
              <SelectableCard
                key={`primary-${goal}`}
                title={GOAL_OPTIONS.find((item) => item.value === goal)?.label ?? goal}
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
      </Card>

      {error ? <p className="text-sm text-[var(--ef-error)]">{error}</p> : null}
      {message && !dirty ? (
        <p className="text-sm text-[var(--ef-primary)]">{message}</p>
      ) : null}

      <Button className="w-full" onClick={save} disabled={!dirty || saving}>
        {saving ? "Salvataggio…" : "Salva profilo"}
      </Button>

      {dirty ? (
        <div
          className="fixed inset-x-0 z-40 border-t border-[var(--ef-border)] bg-[var(--ef-elevated)]/95 px-3 py-3 backdrop-blur-md"
          style={{
            bottom: "calc(var(--ef-nav-height) + var(--ef-safe-bottom))",
            paddingLeft: "calc(0.75rem + var(--ef-safe-left))",
            paddingRight: "calc(0.75rem + var(--ef-safe-right))",
          }}
        >
          <div className="mx-auto flex w-full max-w-3xl items-center gap-2 lg:max-w-5xl">
            <p className="min-w-0 flex-1 text-xs leading-snug text-[var(--ef-text-secondary)]">
              Modifiche non salvate (livello / giorni / profilo).
            </p>
            <Button variant="ghost" className="!min-h-[40px] shrink-0 !px-3 !text-xs" onClick={discard}>
              Annulla
            </Button>
            <Button className="!min-h-[40px] shrink-0 !px-4" onClick={save} disabled={saving}>
              Salva
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
