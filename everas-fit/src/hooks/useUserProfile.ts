"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { clearWorkoutHistory, replaceWorkoutHistory } from "@/src/fitness/storage";
import type { WorkoutSessionRecord } from "@/src/fitness/types";
import { finalizeProfile } from "@/src/profile/defaults";
import {
  clearUserProfile,
  exportProfileBundle,
  getCachedProfileSnapshot,
  getStayLoggedInPreference,
  importProfileBundle,
  readUserProfile,
  setStayLoggedInPreference,
  subscribeProfileStorage,
  writeUserProfile,
} from "@/src/profile/storage";
import { subscribeStayLoggedIn } from "@/src/profile/sessionPreference";
import type { ProfileExportBundle, UserProfile } from "@/src/profile/types";

const SERVER_SNAPSHOT = "null";

export function useUserProfile() {
  const snapshot = useSyncExternalStore(
    subscribeProfileStorage,
    getCachedProfileSnapshot,
    () => SERVER_SNAPSHOT,
  );

  const ready = useSyncExternalStore(
    subscribeProfileStorage,
    () => true,
    () => false,
  );

  const profile = useMemo(() => {
    if (snapshot === "null") return null;
    try {
      return JSON.parse(snapshot) as UserProfile;
    } catch {
      return readUserProfile();
    }
  }, [snapshot]);

  const saveProfile = useCallback((next: UserProfile | Parameters<typeof finalizeProfile>[0]) => {
    const finalized = finalizeProfile(next);
    writeUserProfile(finalized);
    return finalized;
  }, []);

  const updateProfile = useCallback((partial: Partial<UserProfile>) => {
    const current = readUserProfile();
    if (!current) return null;
    const next = finalizeProfile({ ...current, ...partial, id: current.id, createdAt: current.createdAt });
    writeUserProfile(next);
    return next;
  }, []);

  const clearProfile = useCallback((alsoClearHistory: boolean) => {
    clearUserProfile();
    if (alsoClearHistory) clearWorkoutHistory();
  }, []);

  const stayLoggedIn = useSyncExternalStore(
    subscribeStayLoggedIn,
    getStayLoggedInPreference,
    () => true,
  );

  const setStayLoggedIn = useCallback((value: boolean) => {
    setStayLoggedInPreference(value);
  }, []);

  const exportJson = useCallback((includeHistory = true) => {
    return exportProfileBundle(includeHistory);
  }, []);

  const importJson = useCallback((bundle: unknown, alsoImportHistory = true) => {
    const profileNext = importProfileBundle(bundle);
    if (alsoImportHistory) {
      const data = bundle as Partial<ProfileExportBundle>;
      if (Array.isArray(data.workoutHistory)) {
        replaceWorkoutHistory(data.workoutHistory as WorkoutSessionRecord[]);
      }
    }
    return profileNext;
  }, []);

  return {
    ready,
    profile,
    hasProfile: profile != null,
    stayLoggedIn,
    setStayLoggedIn,
    saveProfile,
    updateProfile,
    clearProfile,
    exportJson,
    importJson,
  };
}
