import {
  dualRemoveSync,
  dualWriteSync,
  hydrateFromIdbIfMissing,
} from "@/src/lib/persist/idb";
import type { LiveWalkSnapshot, WalkSessionRecord } from "./types";

const HISTORY_KEY = "everasfit-walk-history";
const LIVE_KEY = "everasfit-walk-live";
const VOICE_PREF_KEY = "everasfit-walk-voice-enabled";

const listeners = new Set<() => void>();
let cachedHistoryJson: string | null = null;
let hydrateStarted = false;

function emit() {
  cachedHistoryJson = null;
  listeners.forEach((l) => l());
}

function writeHistory(records: WalkSessionRecord[]) {
  dualWriteSync(HISTORY_KEY, JSON.stringify(records.slice(0, 300)));
  emit();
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

/** Restore LS from IndexedDB once per page load if LS was emptied. */
export function ensureWalkStorageHydrated(): void {
  if (typeof window === "undefined" || hydrateStarted) return;
  hydrateStarted = true;
  void (async () => {
    await hydrateFromIdbIfMissing(HISTORY_KEY);
    await hydrateFromIdbIfMissing(LIVE_KEY);
    emit();
  })();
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

/** Insert or replace by id — used for progressive autosave (no duplicates). */
export function upsertWalkSession(record: WalkSessionRecord) {
  if (typeof window === "undefined") return;
  const history = readWalkHistory();
  const idx = history.findIndex((item) => item.id === record.id);
  if (idx >= 0) {
    history[idx] = record;
  } else {
    history.unshift(record);
  }
  writeHistory(history);
}

export function appendWalkSession(record: WalkSessionRecord) {
  upsertWalkSession({ ...record, status: record.status ?? "completed" });
  if (record.status === "completed" || record.status === "partial") {
    clearLiveWalkSnapshot();
  }
}

export function replaceWalkHistory(records: WalkSessionRecord[]) {
  if (typeof window === "undefined") return;
  writeHistory(Array.isArray(records) ? records : []);
}

export function saveLiveWalkSnapshot(snapshot: LiveWalkSnapshot) {
  if (typeof window === "undefined") return;
  dualWriteSync(LIVE_KEY, JSON.stringify(snapshot));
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
  dualRemoveSync(LIVE_KEY);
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

/** Build a durable history row from a live snapshot (no invented steps/time). */
export function walkRecordFromLive(
  snap: LiveWalkSnapshot,
  status: WalkSessionRecord["status"],
): WalkSessionRecord {
  const durationSec = Math.floor(snap.elapsedActiveMs / 1000);
  return {
    id: snap.id,
    startedAt: snap.startedAt,
    endedAt: new Date().toISOString(),
    durationSec,
    steps: snap.steps,
    distanceMeters: snap.distanceMeters,
    distanceSource: snap.distanceSource,
    caloriesKcal: snap.caloriesKcal,
    averageSpeedMps:
      snap.distanceMeters != null && durationSec > 0
        ? Math.round((snap.distanceMeters / durationSec) * 100) / 100
        : null,
    motionInterrupted: snap.motionInterrupted,
    gpsUnavailable: snap.gpsUnavailable,
    status,
  };
}
