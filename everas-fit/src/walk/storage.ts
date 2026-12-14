import type { LiveWalkSnapshot, WalkSessionRecord } from "./types";

const HISTORY_KEY = "everasfit-walk-history";
const LIVE_KEY = "everasfit-walk-live";
const VOICE_PREF_KEY = "everasfit-walk-voice-enabled";

const listeners = new Set<() => void>();
let cachedHistoryJson: string | null = null;

function emit() {
  cachedHistoryJson = null;
  listeners.forEach((l) => l());
}

export function subscribeWalkStorage(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === HISTORY_KEY || event.key === LIVE_KEY || event.key === null) {
      onChange();
    }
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

export function getCachedWalkHistorySnapshot() {
  if (cachedHistoryJson == null) {
    cachedHistoryJson = JSON.stringify(readWalkHistory());
  }
  return cachedHistoryJson;
}

export function readWalkHistory(): WalkSessionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WalkSessionRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendWalkSession(record: WalkSessionRecord) {
  if (typeof window === "undefined") return;
  const history = readWalkHistory();
  if (history.some((item) => item.id === record.id)) return;
  history.unshift(record);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 300)));
  } catch {
    // ignore quota
  }
  clearLiveWalkSnapshot();
  emit();
}

export function replaceWalkHistory(records: WalkSessionRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(Array.isArray(records) ? records.slice(0, 300) : []),
    );
  } catch {
    // ignore
  }
  emit();
}

export function saveLiveWalkSnapshot(snapshot: LiveWalkSnapshot) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LIVE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore
  }
}

export function readLiveWalkSnapshot(): LiveWalkSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LIVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LiveWalkSnapshot;
  } catch {
    return null;
  }
}

export function clearLiveWalkSnapshot() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LIVE_KEY);
  } catch {
    // ignore
  }
}

export function readWalkVoiceEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(VOICE_PREF_KEY);
    if (raw == null) return true;
    return raw === "1" || raw === "true";
  } catch {
    return true;
  }
}

export function writeWalkVoiceEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VOICE_PREF_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}
