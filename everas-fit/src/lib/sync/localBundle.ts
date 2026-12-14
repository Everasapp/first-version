"use client";

import { readProgramSettings, readWorkoutHistory } from "@/src/fitness/storage";
import { readReminderPrefs } from "@/src/lib/notifications/reminderPrefs";
import { readUserProfile } from "@/src/profile/storage";
import { readWalkHistory } from "@/src/walk/storage";

const AUDIO_KEY = "everasfit-evera-audio-prefs-v1";
const SYNC_META_KEY = "everasfit-sync-meta-v1";
const LOCAL_BACKUP_KEY = "everasfit-pre-migrate-backup-v1";

export type SyncMeta = {
  lastSyncedAt: string | null;
  lastPullAt: string | null;
  lastPushAt: string | null;
  userId: string | null;
  email: string | null;
};

export type LocalSyncBundle = {
  profile: unknown;
  profileUpdatedAt: string;
  programSettings: unknown;
  programSettingsUpdatedAt: string;
  workoutHistory: unknown;
  workoutHistoryUpdatedAt: string;
  walkHistory: unknown;
  walkHistoryUpdatedAt: string;
  audioPrefs: unknown;
  audioPrefsUpdatedAt: string;
  reminderPrefs: unknown;
  reminderPrefsUpdatedAt: string;
  livePointers: unknown;
  livePointersUpdatedAt: string;
};

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function collectionStamp(value: unknown, fallbackKeys: string[]): string {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    if (typeof obj.updatedAt === "string") return obj.updatedAt;
  }
  if (Array.isArray(value) && value.length > 0) {
    let max = 0;
    for (const item of value) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      for (const key of fallbackKeys) {
        const t = typeof row[key] === "string" ? Date.parse(row[key] as string) : 0;
        if (t > max) max = t;
      }
    }
    if (max > 0) return new Date(max).toISOString();
  }
  return new Date().toISOString();
}

export function readSyncMeta(): SyncMeta {
  const raw = readJson(SYNC_META_KEY) as Partial<SyncMeta> | null;
  return {
    lastSyncedAt: typeof raw?.lastSyncedAt === "string" ? raw.lastSyncedAt : null,
    lastPullAt: typeof raw?.lastPullAt === "string" ? raw.lastPullAt : null,
    lastPushAt: typeof raw?.lastPushAt === "string" ? raw.lastPushAt : null,
    userId: typeof raw?.userId === "string" ? raw.userId : null,
    email: typeof raw?.email === "string" ? raw.email : null,
  };
}

export function writeSyncMeta(meta: SyncMeta): void {
  try {
    window.localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export function collectLocalSyncBundle(): LocalSyncBundle {
  const profile = readUserProfile();
  const workouts = readWorkoutHistory();
  const walks = readWalkHistory();
  const settings = readProgramSettings();
  const audioPrefs = readJson(AUDIO_KEY) ?? {};
  const reminderPrefs = readReminderPrefs();

  return {
    profile,
    profileUpdatedAt: profile?.updatedAt || collectionStamp(profile, ["updatedAt"]),
    programSettings: settings,
    programSettingsUpdatedAt: collectionStamp(settings, ["updatedAt"]),
    workoutHistory: workouts,
    workoutHistoryUpdatedAt: collectionStamp(workouts, ["endedAt", "startedAt"]),
    walkHistory: walks,
    walkHistoryUpdatedAt: collectionStamp(walks, ["endedAt", "startedAt"]),
    audioPrefs,
    audioPrefsUpdatedAt: collectionStamp(audioPrefs, ["updatedAt"]),
    reminderPrefs,
    reminderPrefsUpdatedAt: new Date().toISOString(),
    livePointers: {
      interruptedSession: profile?.interruptedSession ?? null,
    },
    livePointersUpdatedAt: new Date().toISOString(),
  };
}

export function saveLocalBackup(): void {
  try {
    const bundle = {
      savedAt: new Date().toISOString(),
      ...collectLocalSyncBundle(),
    };
    window.localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(bundle));
  } catch {
    // ignore quota
  }
}

export function clearLocalAccountData(): void {
  const keys = [
    "everasfit-profile-v1",
    "everasfit-workout-history",
    "everasfit-tbb-settings",
    "everasfit-walk-history",
    "everasfit-walk-live",
    "everasfit-live-session-v1",
    "everasfit-evera-audio-prefs-v1",
    "everasfit-reminder-prefs-v1",
    SYNC_META_KEY,
  ];
  for (const key of keys) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
  try {
    indexedDB.deleteDatabase("everasfit-persist-v1");
  } catch {
    // ignore
  }
}
