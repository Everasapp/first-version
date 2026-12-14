import { beforeEach, describe, expect, it } from "vitest";
import { createEmptyProfileDraft, finalizeProfile } from "../defaults";
import {
  PROFILE_STORAGE_KEY,
  clearUserProfile,
  getStayLoggedInPreference,
  readUserProfile,
  setStayLoggedInPreference,
  writeUserProfile,
} from "../storage";
import { STAY_LOGGED_IN_KEY } from "../sessionPreference";
import { validateDraftForStep } from "../validation";

function makeProfile(overrides: Partial<ReturnType<typeof createEmptyProfileDraft>> = {}) {
  return finalizeProfile({
    ...createEmptyProfileDraft(),
    name: "Marina",
    email: "marina@example.com",
    newsletterOptIn: true,
    ...overrides,
  });
}

describe("profile persistence + stay logged in", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("defaults stay-logged-in to true and writes profile to localStorage", () => {
    expect(getStayLoggedInPreference()).toBe(true);
    const profile = makeProfile();
    writeUserProfile(profile);

    expect(localStorage.getItem(PROFILE_STORAGE_KEY)).toBeTruthy();
    expect(sessionStorage.getItem(PROFILE_STORAGE_KEY)).toBeNull();
    expect(readUserProfile()?.name).toBe("Marina");
    expect(readUserProfile()?.email).toBe("marina@example.com");
  });

  it("with stay-logged-in off, stores profile only in sessionStorage", () => {
    setStayLoggedInPreference(false);
    expect(localStorage.getItem(STAY_LOGGED_IN_KEY)).toBe("0");

    writeUserProfile(makeProfile());
    expect(sessionStorage.getItem(PROFILE_STORAGE_KEY)).toBeTruthy();
    expect(localStorage.getItem(PROFILE_STORAGE_KEY)).toBeNull();
    expect(readUserProfile()?.name).toBe("Marina");
  });

  it("moving stay-logged-in from session to local keeps the same profile", () => {
    setStayLoggedInPreference(false);
    writeUserProfile(makeProfile({ name: "Giulia", email: "giulia@example.com" }));
    expect(sessionStorage.getItem(PROFILE_STORAGE_KEY)).toBeTruthy();

    setStayLoggedInPreference(true);
    expect(localStorage.getItem(PROFILE_STORAGE_KEY)).toBeTruthy();
    expect(sessionStorage.getItem(PROFILE_STORAGE_KEY)).toBeNull();
    expect(readUserProfile()?.name).toBe("Giulia");
  });

  it("clearUserProfile removes both stores", () => {
    writeUserProfile(makeProfile());
    setStayLoggedInPreference(false);
    writeUserProfile(makeProfile({ name: "Temp" }));
    clearUserProfile();
    expect(readUserProfile()).toBeNull();
    expect(localStorage.getItem(PROFILE_STORAGE_KEY)).toBeNull();
    expect(sessionStorage.getItem(PROFILE_STORAGE_KEY)).toBeNull();
  });

  it("reads legacy localStorage profiles without email", () => {
    const legacy = makeProfile();
    const raw = JSON.parse(JSON.stringify(legacy)) as Record<string, unknown>;
    delete raw.email;
    delete raw.newsletterOptIn;
    raw.schemaVersion = 2;
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(raw));

    const restored = readUserProfile();
    expect(restored?.name).toBe("Marina");
    expect(restored?.email).toBe("");
    expect(restored?.newsletterOptIn).toBe(false);
  });

  it("requires name + email on onboarding step 0", () => {
    const draft = createEmptyProfileDraft();
    expect(validateDraftForStep(0, draft)).toMatch(/2 caratteri|email/i);
    draft.name = "Marina";
    expect(validateDraftForStep(0, draft)).toMatch(/email/i);
    draft.email = "marina@example.com";
    expect(validateDraftForStep(0, draft)).toBeNull();
  });

  it("keeps OTP step open and validates schedule on step 5", () => {
    const draft = createEmptyProfileDraft();
    draft.name = "Marina";
    draft.email = "marina@example.com";
    expect(validateDraftForStep(1, draft)).toBeNull();
    draft.schedule = draft.schedule.map((slot) => ({
      ...slot,
      sessionsOnDay: 0 as const,
      secondaryPreferredTime: null,
    }));
    expect(validateDraftForStep(5, draft)).toMatch(/sessione/i);
  });
});
