/**
 * "Resta connessa" — when true, profile lives in localStorage across sessions.
 * When false, profile is kept in sessionStorage only (cleared when the tab/browser closes).
 * Default: true (preserve existing users who already have a local profile).
 */

export const STAY_LOGGED_IN_KEY = "everasfit-stay-logged-in";

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeStayLoggedIn(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STAY_LOGGED_IN_KEY || event.key === null) onChange();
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

export function readStayLoggedIn(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(STAY_LOGGED_IN_KEY);
    if (raw === null) return true;
    return raw === "1";
  } catch {
    return true;
  }
}

export function writeStayLoggedIn(value: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STAY_LOGGED_IN_KEY, value ? "1" : "0");
  } catch {
    // private mode / quota — preference may not stick
  }
  emit();
}

/** Active store for profile/history based on the stay-logged-in flag. */
export function getProfileStore(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return readStayLoggedIn() ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}
