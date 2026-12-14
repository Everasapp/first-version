/** Progressive onboarding draft — survives refresh / accidental exit. */

import type { ReminderPrefs } from "@/src/lib/notifications/reminderPrefs";
import { createEmptyProfileDraft } from "./defaults";
import type { ProfileDraft } from "./validation";
import { validateProfileComplete } from "./validation";
import { readUserProfile } from "./storage";

export const ONBOARDING_DRAFT_KEY = "everasfit-onboarding-draft-v1";

export type OnboardingProgress = {
  version: 1;
  step: number;
  draft: ProfileDraft;
  emailVerified: boolean;
  stayLoggedIn: boolean;
  reminderPrefs: ReminderPrefs;
  updatedAt: string;
};

const DEFAULT_REMINDERS: ReminderPrefs = {
  enabled: false,
  leadMinutes: [0],
};

export function createDefaultOnboardingProgress(): OnboardingProgress {
  return {
    version: 1,
    step: 0,
    draft: createEmptyProfileDraft(),
    emailVerified: false,
    stayLoggedIn: true,
    reminderPrefs: { ...DEFAULT_REMINDERS },
    updatedAt: new Date().toISOString(),
  };
}

export function readOnboardingProgress(): OnboardingProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingProgress>;
    if (parsed.version !== 1 || !parsed.draft || typeof parsed.draft !== "object") {
      return null;
    }
    const step =
      typeof parsed.step === "number" && parsed.step >= 0 && parsed.step <= 10
        ? Math.floor(parsed.step)
        : 0;
    return {
      version: 1,
      step,
      draft: { ...createEmptyProfileDraft(), ...parsed.draft },
      emailVerified: parsed.emailVerified === true,
      stayLoggedIn: parsed.stayLoggedIn !== false,
      reminderPrefs:
        parsed.reminderPrefs && typeof parsed.reminderPrefs === "object"
          ? {
              enabled: parsed.reminderPrefs.enabled === true,
              leadMinutes: Array.isArray(parsed.reminderPrefs.leadMinutes)
                ? parsed.reminderPrefs.leadMinutes
                : [0],
            }
          : { ...DEFAULT_REMINDERS },
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function writeOnboardingProgress(
  progress: Omit<OnboardingProgress, "version" | "updatedAt"> & {
    updatedAt?: string;
  },
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: OnboardingProgress = {
      version: 1,
      step: progress.step,
      draft: progress.draft,
      emailVerified: progress.emailVerified,
      stayLoggedIn: progress.stayLoggedIn,
      reminderPrefs: progress.reminderPrefs,
      updatedAt: progress.updatedAt ?? new Date().toISOString(),
    };
    window.localStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota
  }
}

export function clearOnboardingProgress(): void {
  try {
    window.localStorage.removeItem(ONBOARDING_DRAFT_KEY);
  } catch {
    // ignore
  }
}

/** True when a finished local profile exists. */
export function hasCompletedProfile(): boolean {
  const profile = readUserProfile();
  if (!profile) return false;
  return validateProfileComplete(profile) === null;
}

/** Authenticated (or draft in progress) without a finished profile. */
export function needsOnboardingResume(): boolean {
  if (hasCompletedProfile()) return false;
  return readOnboardingProgress() != null;
}
