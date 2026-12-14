import { afterEach, describe, expect, it } from "vitest";
import {
  ONBOARDING_DRAFT_KEY,
  clearOnboardingProgress,
  createDefaultOnboardingProgress,
  hasCompletedProfile,
  needsOnboardingResume,
  readOnboardingProgress,
  writeOnboardingProgress,
} from "@/src/profile/onboardingDraft";
import { PROFILE_STORAGE_KEY } from "@/src/profile/storage";

describe("onboardingDraft", () => {
  afterEach(() => {
    window.localStorage.removeItem(ONBOARDING_DRAFT_KEY);
    window.localStorage.removeItem(PROFILE_STORAGE_KEY);
  });

  it("persists and restores step + draft fields", () => {
    const base = createDefaultOnboardingProgress();
    base.step = 3;
    base.draft.name = "Marina";
    base.draft.email = "marina@example.com";
    base.emailVerified = true;
    writeOnboardingProgress(base);

    const loaded = readOnboardingProgress();
    expect(loaded?.step).toBe(3);
    expect(loaded?.draft.name).toBe("Marina");
    expect(loaded?.emailVerified).toBe(true);
    expect(needsOnboardingResume()).toBe(true);
    expect(hasCompletedProfile()).toBe(false);
  });

  it("clears draft", () => {
    writeOnboardingProgress(createDefaultOnboardingProgress());
    clearOnboardingProgress();
    expect(readOnboardingProgress()).toBeNull();
    expect(needsOnboardingResume()).toBe(false);
  });
});
