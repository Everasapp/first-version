"use client";

import {
  replaceWorkoutHistory,
  writeProgramSettings,
} from "@/src/fitness/storage";
import type { UserProgramSettings, WorkoutSessionRecord } from "@/src/fitness/types";
import { writeReminderPrefs, type ReminderPrefs } from "@/src/lib/notifications/reminderPrefs";
import { writeUserProfile } from "@/src/profile/storage";
import type { UserProfile } from "@/src/profile/types";
import { replaceWalkHistory } from "@/src/walk/storage";
import type { WalkSessionRecord } from "@/src/walk/types";
import { writeSyncMeta, type SyncMeta } from "./localBundle";

const AUDIO_KEY = "everasfit-evera-audio-prefs-v1";

export function applyRemoteSyncData(
  data: Record<string, unknown>,
  meta: Partial<SyncMeta>,
): void {
  if (data.profile && typeof data.profile === "object") {
    try {
      writeUserProfile(data.profile as UserProfile);
    } catch (err) {
      console.error("apply_remote_profile_failed", err);
    }
  }
  if (data.programSettings && typeof data.programSettings === "object") {
    writeProgramSettings(data.programSettings as UserProgramSettings);
  }
  if (Array.isArray(data.workoutHistory)) {
    replaceWorkoutHistory(data.workoutHistory as WorkoutSessionRecord[]);
  }
  if (Array.isArray(data.walkHistory)) {
    replaceWalkHistory(data.walkHistory as WalkSessionRecord[]);
  }
  if (data.audioPrefs && typeof data.audioPrefs === "object") {
    try {
      window.localStorage.setItem(AUDIO_KEY, JSON.stringify(data.audioPrefs));
    } catch {
      // ignore
    }
  }
  if (data.reminderPrefs && typeof data.reminderPrefs === "object") {
    writeReminderPrefs(data.reminderPrefs as ReminderPrefs);
  }

  const now = new Date().toISOString();
  writeSyncMeta({
    lastSyncedAt: typeof meta.lastSyncedAt === "string" ? meta.lastSyncedAt : now,
    lastPullAt: typeof meta.lastPullAt === "string" ? meta.lastPullAt : now,
    lastPushAt: meta.lastPushAt ?? null,
    userId: meta.userId ?? null,
    email: meta.email ?? null,
  });
}
