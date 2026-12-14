import { readWorkoutHistory } from "@/src/fitness/storage";
import { finalizeProfile } from "./defaults";
import { expandWeekSchedule } from "./schedule";
import {
  getProfileStore,
  readStayLoggedIn,
  writeStayLoggedIn,
} from "./sessionPreference";
import type { ProfileExportBundle, UserProfile } from "./types";
import { PROFILE_SCHEMA_VERSION } from "./types";

export const PROFILE_STORAGE_KEY = "everasfit-profile-v1";

const listeners = new Set<() => void>();

/** Cached JSON for useSyncExternalStore identity stability. */
let cachedProfileJson: string | null = null;

function emit() {
  cachedProfileJson = null;
  listeners.forEach((listener) => listener());
}

export function getCachedProfileSnapshot(): string {
  if (cachedProfileJson == null) {
    const profile = readUserProfile();
    cachedProfileJson = profile ? JSON.stringify(profile) : "null";
  }
  return cachedProfileJson;
}

export function subscribeProfileStorage(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === PROFILE_STORAGE_KEY || event.key === null) onChange();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(onChange);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function isAgeBand(value: unknown): value is UserProfile["ageBand"] {
  return value === "18-29" || value === "30-39" || value === "40-49" || value === "50+";
}

function isLevel(value: unknown): value is UserProfile["level"] {
  return value === "beginner" || value === "intermediate" || value === "advanced";
}

function normalizeProfile(raw: unknown): UserProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const parsed = raw as Partial<UserProfile> & { email?: unknown };
  if (typeof parsed.name !== "string" || !parsed.name.trim()) return null;
  if (!isAgeBand(parsed.ageBand) || !isLevel(parsed.level)) return null;
  if (!Array.isArray(parsed.schedule) || !Array.isArray(parsed.goals)) return null;
  if (!parsed.equipment || typeof parsed.equipment !== "object") return null;

  const emailRaw = typeof parsed.email === "string" ? parsed.email.trim().toLowerCase() : "";
  // Legacy profiles (pre-email) remain valid; new onboarding requires email.
  const email = emailRaw.includes("@") ? emailRaw : "";

  const lifePhaseRaw = (parsed as { lifePhase?: unknown }).lifePhase;
  const lifePhase =
    lifePhaseRaw === "premenopause" ||
    lifePhaseRaw === "perimenopause" ||
    lifePhaseRaw === "menopause_post" ||
    lifePhaseRaw === "prefer_not_to_say"
      ? lifePhaseRaw
      : null;

  const interrupted = (parsed as { interruptedSession?: UserProfile["interruptedSession"] })
    .interruptedSession;

  const newsletterOptIn = Boolean(
    (parsed as { newsletterOptIn?: unknown }).newsletterOptIn,
  );

  return finalizeProfile({
    schemaVersion: PROFILE_SCHEMA_VERSION,
    id: typeof parsed.id === "string" ? parsed.id : undefined,
    name: parsed.name,
    email,
    newsletterOptIn,
    ageBand: parsed.ageBand,
    level: parsed.level,
    lifePhase,
    weeklyFrequency:
      parsed.weeklyFrequency === "custom" ||
      parsed.weeklyFrequency === 1 ||
      parsed.weeklyFrequency === 2 ||
      parsed.weeklyFrequency === 3 ||
      parsed.weeklyFrequency === 4 ||
      parsed.weeklyFrequency === 5 ||
      parsed.weeklyFrequency === 6 ||
      parsed.weeklyFrequency === 7
        ? parsed.weeklyFrequency
        : 3,
    customDaysPerWeek:
      typeof parsed.customDaysPerWeek === "number" ? parsed.customDaysPerWeek : null,
    schedule: expandWeekSchedule(
      parsed.schedule.map((slot) => {
        const rawSessions = (slot as { sessionsOnDay?: unknown }).sessionsOnDay;
        const sessionsOnDay =
          rawSessions === 2 ? 2 : rawSessions === 0 ? 0 : 1;
        const secondary =
          (slot as { secondaryPreferredTime?: unknown }).secondaryPreferredTime;
        return {
          dayOfWeek: slot.dayOfWeek,
          preferredTime: slot.preferredTime || "18:30",
          sessionsOnDay,
          secondaryPreferredTime:
            sessionsOnDay === 2 && typeof secondary === "string" ? secondary : null,
        };
      }),
    ),
    equipment: {
      items: Array.isArray(parsed.equipment.items) ? parsed.equipment.items : ["none"],
      dumbbellWeightsKg: Array.isArray(parsed.equipment.dumbbellWeightsKg)
        ? parsed.equipment.dumbbellWeightsKg.filter((n) => typeof n === "number")
        : [],
      otherNote:
        typeof parsed.equipment.otherNote === "string" ? parsed.equipment.otherNote : "",
    },
    goals: Array.isArray(parsed.goals)
      ? parsed.goals.filter((g): g is UserProfile["goals"][number] => typeof g === "string")
      : ["wellbeing"],
    primaryGoal:
      typeof (parsed as { primaryGoal?: unknown }).primaryGoal === "string"
        ? ((parsed as { primaryGoal: UserProfile["primaryGoal"] }).primaryGoal)
        : null,
    declaredLevel:
      (parsed as { declaredLevel?: unknown }).declaredLevel === "beginner" ||
      (parsed as { declaredLevel?: unknown }).declaredLevel === "intermediate" ||
      (parsed as { declaredLevel?: unknown }).declaredLevel === "advanced"
        ? ((parsed as { declaredLevel: UserProfile["declaredLevel"] }).declaredLevel)
        : null,
    heightCm:
      typeof (parsed as { heightCm?: unknown }).heightCm === "number"
        ? (parsed as { heightCm: number }).heightCm
        : null,
    weightKg:
      typeof (parsed as { weightKg?: unknown }).weightKg === "number"
        ? (parsed as { weightKg: number }).weightKg
        : null,
    preferredSessionMinutes: ([20, 30, 40, 45, 60] as const).includes(
      (parsed as { preferredSessionMinutes?: number }).preferredSessionMinutes as 20,
    )
      ? ((parsed as { preferredSessionMinutes: UserProfile["preferredSessionMinutes"] })
          .preferredSessionMinutes)
      : null,
    nextSessionIndexByLevel: {
      beginner: parsed.nextSessionIndexByLevel?.beginner ?? 0,
      intermediate: parsed.nextSessionIndexByLevel?.intermediate ?? 0,
      advanced: parsed.nextSessionIndexByLevel?.advanced ?? 0,
    },
    interruptedSession:
      interrupted &&
      typeof interrupted.sessionId === "string" &&
      typeof interrupted.startedAt === "string"
        ? {
            ...interrupted,
            sessionKind:
              interrupted.sessionKind === "secondary_mobility"
                ? "secondary_mobility"
                : "primary",
          }
        : null,
    createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : undefined,
  });
}

function readRawFrom(store: Storage | null): string | null {
  if (!store) return null;
  try {
    return store.getItem(PROFILE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function readUserProfile(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const preferred = getProfileStore();
    const rawPreferred = readRawFrom(preferred);
    if (rawPreferred) {
      const profile = normalizeProfile(JSON.parse(rawPreferred));
      if (profile) return profile;
    }

    // Fallback: other store (e.g. user toggled "resta connessa" or legacy data).
    const other =
      preferred === window.localStorage ? window.sessionStorage : window.localStorage;
    const rawOther = readRawFrom(other);
    if (rawOther) {
      const profile = normalizeProfile(JSON.parse(rawOther));
      if (profile) return profile;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Persist profile according to the stay-logged-in flag.
 * Clears the opposite store so stale copies cannot resurrect after logout/session end.
 */
export function writeUserProfile(profile: UserProfile) {
  if (typeof window === "undefined") {
    throw new Error("Salvataggio disponibile solo nel browser.");
  }
  const next = finalizeProfile(profile);
  const store = getProfileStore();
  if (!store) {
    throw new Error(
      "Memoria del browser non disponibile. Controlla la modalità privata e riprova.",
    );
  }
  const payload = JSON.stringify(next);
  try {
    store.setItem(PROFILE_STORAGE_KEY, payload);
  } catch {
    throw new Error(
      "Memoria del browser piena o non disponibile. Libera spazio e riprova.",
    );
  }
  const verified = store.getItem(PROFILE_STORAGE_KEY);
  if (!verified) {
    throw new Error("Il profilo non risulta salvato. Riprova.");
  }
  // Drop the other store copy to avoid conflicting sessions.
  try {
    const other =
      store === window.localStorage ? window.sessionStorage : window.localStorage;
    other.removeItem(PROFILE_STORAGE_KEY);
  } catch {
    // ignore
  }
  emit();
}

export function clearUserProfile() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    window.sessionStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch {
    // ignore
  }
  emit();
}

/** Apply stay-logged-in preference and re-seat an existing profile in the right store. */
export function setStayLoggedInPreference(value: boolean) {
  const current = readUserProfile();
  writeStayLoggedIn(value);
  if (current) {
    writeUserProfile(current);
  } else {
    emit();
  }
}

export function getStayLoggedInPreference() {
  return readStayLoggedIn();
}

export function exportProfileBundle(includeHistory = true): ProfileExportBundle {
  const profile = readUserProfile();
  if (!profile) {
    throw new Error("Nessun profilo da esportare.");
  }
  return {
    kind: "everasfit-profile-export",
    exportedAt: new Date().toISOString(),
    profile,
    workoutHistory: includeHistory ? readWorkoutHistory() : undefined,
  };
}

export function importProfileBundle(raw: unknown): UserProfile {
  const data = raw as Partial<ProfileExportBundle>;
  if (data.kind !== "everasfit-profile-export" || !data.profile) {
    throw new Error("File non valido. Usa un export EverasFit.");
  }
  const profile = normalizeProfile(data.profile);
  if (!profile) throw new Error("Profilo nel file non riconosciuto.");
  writeUserProfile(profile);
  return profile;
}
