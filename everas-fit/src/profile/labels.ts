import type {
  AgeBand,
  EquipmentId,
  FitnessLevel,
  GoalId,
  LifePhase,
  PreferredSessionMinutes,
  WeekdayIndex,
  WeeklyFrequencyChoice,
} from "./types";

export const LIFE_PHASE_OPTIONS: Array<{
  value: Exclude<LifePhase, null>;
  label: string;
  description: string;
}> = [
  {
    value: "premenopause",
    label: "Prima della menopausa",
    description: "Orientamento facoltativo sulle priorità di allenamento.",
  },
  {
    value: "perimenopause",
    label: "Perimenopausa",
    description: "Orientamento facoltativo sulle priorità di allenamento.",
  },
  {
    value: "menopause_post",
    label: "Menopausa o postmenopausa",
    description: "Orientamento facoltativo sulle priorità di allenamento.",
  },
  {
    value: "prefer_not_to_say",
    label: "Preferisco non rispondere",
    description: "Nessuna priorità aggiuntiva da questa risposta.",
  },
];

export const AGE_BAND_OPTIONS: Array<{ value: AgeBand; label: string }> = [
  { value: "18-29", label: "18–29 anni" },
  { value: "30-39", label: "30–39 anni" },
  { value: "40-49", label: "40–49 anni" },
  { value: "50+", label: "50+" },
];

export const LEVEL_OPTIONS: Array<{
  value: FitnessLevel;
  label: string;
  description: string;
}> = [
  {
    value: "beginner",
    label: "Principiante",
    description:
      "Non mi alleno regolarmente oppure sto ricominciando dopo un periodo di inattività.",
  },
  {
    value: "intermediate",
    label: "Intermedio",
    description: "Mi alleno già e conosco gli esercizi di base.",
  },
  {
    value: "advanced",
    label: "Avanzato",
    description: "Mi alleno regolarmente e ho una buona preparazione fisica.",
  },
];

export const SESSION_DURATION_OPTIONS: Array<{
  value: PreferredSessionMinutes;
  label: string;
}> = [
  { value: 20, label: "20 minuti" },
  { value: 30, label: "30 minuti" },
  { value: 40, label: "40 minuti" },
  { value: 45, label: "45 minuti" },
  { value: 60, label: "60 minuti" },
];

export const FREQUENCY_OPTIONS: Array<{
  value: WeeklyFrequencyChoice;
  label: string;
  hint: string;
}> = [
  {
    value: 1,
    label: "1 volta alla settimana",
    hint: "Minimo per mantenere il contatto con il movimento, con pieno recupero.",
  },
  {
    value: 2,
    label: "2 volte alla settimana",
    hint: "Ideale per ripartire o per un ritmo molto gentile, con ampio recupero.",
  },
  {
    value: 3,
    label: "3 volte alla settimana",
    hint: "Equilibrio consigliato tra stimolo e recupero per la maggior parte delle persone.",
  },
  {
    value: 4,
    label: "4 volte alla settimana",
    hint: "Buon ritmo se recuperi bene. Alterna intensità e non fare quattro sessioni pesanti di fila.",
  },
  {
    value: 5,
    label: "5 volte alla settimana",
    hint: "Solo se il recupero è buono. Includi sessioni più leggere o di mobilità.",
  },
  {
    value: 6,
    label: "6 volte alla settimana",
    hint: "Ritmo alto: privilegia mobilità e recupero attivo nei giorni più densi.",
  },
  {
    value: 7,
    label: "7 volte alla settimana",
    hint: "Ogni giorno: la seconda sessione giornaliera resta leggera (mobilità/stretching).",
  },
  {
    value: "custom",
    label: "Frequenza personalizzata",
    hint: "Scegli tu quanti giorni (1–7), rispettando sempre il recupero muscolare.",
  },
];

export const WEEKDAY_OPTIONS: Array<{ value: WeekdayIndex; label: string; short: string }> =
  [
    { value: 0, label: "Lunedì", short: "Lun" },
    { value: 1, label: "Martedì", short: "Mar" },
    { value: 2, label: "Mercoledì", short: "Mer" },
    { value: 3, label: "Giovedì", short: "Gio" },
    { value: 4, label: "Venerdì", short: "Ven" },
    { value: 5, label: "Sabato", short: "Sab" },
    { value: 6, label: "Domenica", short: "Dom" },
  ];

export const EQUIPMENT_OPTIONS: Array<{
  value: EquipmentId;
  label: string;
  description: string;
}> = [
  {
    value: "none",
    label: "Nessuna attrezzatura",
    description: "Solo corpo libero.",
  },
  {
    value: "mat",
    label: "Tappetino",
    description: "Per esercizi a terra e stretching.",
  },
  {
    value: "chair",
    label: "Sedia stabile",
    description: "Supporto per squat assistiti e equilibrio.",
  },
  {
    value: "dumbbells",
    label: "Manubri",
    description: "Indica i pesi che hai a casa.",
  },
  {
    value: "bands",
    label: "Elastici fitness",
    description: "Bande elastiche di resistenza.",
  },
  {
    value: "other",
    label: "Altra attrezzatura",
    description: "Puoi annotarla dopo.",
  },
];

export const GOAL_OPTIONS: Array<{ value: GoalId; label: string }> = [
  { value: "strength", label: "Aumentare la forza" },
  { value: "muscle", label: "Aumentare la massa muscolare" },
  { value: "body_comp", label: "Migliorare la composizione corporea" },
  { value: "tone", label: "Tonificare il corpo" },
  { value: "mobility", label: "Migliorare mobilità ed equilibrio" },
  { value: "wellbeing", label: "Mantenersi attive e in salute" },
  { value: "bone_health", label: "Supportare la salute delle ossa" },
];

/** Legacy goals still accepted when reading old profiles. */
export const LEGACY_GOAL_IDS: GoalId[] = ["endurance", "balance"];

export const DEFAULT_PREFERRED_TIME = "18:30";

export function levelLabel(level: FitnessLevel): string {
  return LEVEL_OPTIONS.find((item) => item.value === level)?.label ?? level;
}

export function ageBandLabel(band: AgeBand): string {
  return AGE_BAND_OPTIONS.find((item) => item.value === band)?.label ?? band;
}

export function lifePhaseLabel(phase: LifePhase): string {
  if (phase == null) return "Non indicata";
  return LIFE_PHASE_OPTIONS.find((item) => item.value === phase)?.label ?? phase;
}

export function goalLabels(goals: GoalId[]): string[] {
  return goals.map(
    (goal) => GOAL_OPTIONS.find((item) => item.value === goal)?.label ?? goal,
  );
}

export function weekdayLabel(day: WeekdayIndex): string {
  return WEEKDAY_OPTIONS.find((item) => item.value === day)?.label ?? String(day);
}

export function targetDaysPerWeek(
  weeklyFrequency: WeeklyFrequencyChoice,
  customDaysPerWeek: number | null,
): number {
  if (weeklyFrequency === "custom") {
    return Math.min(7, Math.max(1, customDaysPerWeek ?? 3));
  }
  return weeklyFrequency;
}

/** Prefer concrete schedule when available (frequency redesign). */
export function trainingDaysFromProfile(scheduleLengthOrDays: number): number {
  return Math.min(7, Math.max(0, scheduleLengthOrDays));
}
