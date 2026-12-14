/** Client helpers for EverasFit PWA install UX. */

export const PWA_DISMISS_KEY = "everasfit-pwa-dismiss-until";
export const PWA_INSTALLED_KEY = "everasfit-pwa-installed";
/** Dispatched from Impostazioni to open the install banner. */
export const PWA_OPEN_INSTALL_EVENT = "everasfit:open-pwa-install";
/** 7 days as requested. */
export const PWA_DISMISS_DAYS = 7;

export function requestOpenInstallBanner(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PWA_OPEN_INSTALL_EVENT));
}

export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export type PwaInstallMode = "prompt" | "ios" | "android" | "manual" | null;

export function isStandaloneDisplay(): boolean {
  if (typeof window === "undefined") return false;
  const media = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone =
    "standalone" in window.navigator &&
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return media || iosStandalone;
}

export function isIosDevice(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIphone = /iPhone|iPod/.test(ua);
  const isIpad =
    /iPad/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return isIphone || isIpad;
}

export function isAndroidDevice(): boolean {
  if (typeof window === "undefined") return false;
  return /Android/i.test(window.navigator.userAgent);
}

export function wasInstallDismissedRecently(now = Date.now()): boolean {
  try {
    const raw = window.localStorage.getItem(PWA_DISMISS_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (!Number.isFinite(until)) return false;
    return now < until;
  } catch {
    return false;
  }
}

export function dismissInstallForDays(days = PWA_DISMISS_DAYS): void {
  try {
    const until = Date.now() + days * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(PWA_DISMISS_KEY, String(until));
  } catch {
    // ignore
  }
}

export function clearInstallDismiss(): void {
  try {
    window.localStorage.removeItem(PWA_DISMISS_KEY);
  } catch {
    // ignore
  }
}

export function markPwaInstalled(): void {
  try {
    window.localStorage.setItem(PWA_INSTALLED_KEY, "1");
    window.localStorage.removeItem(PWA_DISMISS_KEY);
  } catch {
    // ignore
  }
}

export function wasPwaMarkedInstalled(): boolean {
  try {
    return window.localStorage.getItem(PWA_INSTALLED_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Routes where the install banner must not interrupt the flow.
 */
export function shouldSuppressInstallBanner(pathname: string): boolean {
  if (pathname === "/" || pathname.startsWith("/onboarding")) return true;
  if (pathname.startsWith("/allenamento")) return true;
  if (pathname.startsWith("/camminata")) return true;
  if (pathname.startsWith("/debug")) return true;
  return false;
}

/** In-app browsers (WhatsApp, Instagram, Facebook, Gmail…) rarely support PWA install. */
export function isRestrictedInAppBrowser(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  return /FBAN|FBAV|Instagram|Line\/|Twitter|LinkedInApp|WhatsApp|GSA\//i.test(ua);
}

export function resolveInstallMode(hasDeferredPrompt: boolean): PwaInstallMode {
  if (isStandaloneDisplay()) return null;
  if (hasDeferredPrompt) return "prompt";
  if (isIosDevice()) return "ios";
  // Android without deferred prompt: show Chrome menu steps (not vague "desktop" copy).
  if (isAndroidDevice()) return "android";
  // Desktop Safari / Firefox / etc. without beforeinstallprompt
  return "manual";
}
