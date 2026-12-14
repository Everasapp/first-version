import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  dismissInstallForDays,
  PWA_DISMISS_DAYS,
  PWA_DISMISS_KEY,
  resolveInstallMode,
  shouldSuppressInstallBanner,
  wasInstallDismissedRecently,
} from "../install";

describe("PWA install helpers", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("suppresses banner on onboarding, workout and walk routes", () => {
    expect(shouldSuppressInstallBanner("/onboarding")).toBe(true);
    expect(shouldSuppressInstallBanner("/allenamento")).toBe(true);
    expect(shouldSuppressInstallBanner("/camminata")).toBe(true);
    expect(shouldSuppressInstallBanner("/home")).toBe(false);
    expect(shouldSuppressInstallBanner("/progressi")).toBe(false);
    expect(shouldSuppressInstallBanner("/profilo")).toBe(false);
  });

  it("stores Non ora dismiss for 7 days", () => {
    const now = 1_000_000_000_000;
    vi.spyOn(Date, "now").mockReturnValue(now);
    dismissInstallForDays(PWA_DISMISS_DAYS);
    const until = Number(window.localStorage.getItem(PWA_DISMISS_KEY));
    expect(until).toBe(now + PWA_DISMISS_DAYS * 24 * 60 * 60 * 1000);
    expect(wasInstallDismissedRecently(now + 1000)).toBe(true);
    expect(
      wasInstallDismissedRecently(now + PWA_DISMISS_DAYS * 24 * 60 * 60 * 1000 + 1),
    ).toBe(false);
  });

  it("prefers native prompt when deferred event exists", () => {
    expect(resolveInstallMode(true)).toBe("prompt");
  });

  it("uses android steps when no deferred prompt on Android", () => {
    vi.stubGlobal("navigator", {
      ...window.navigator,
      userAgent:
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    });
    expect(resolveInstallMode(false)).toBe("android");
  });
});
