"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  createDefaultSettings,
  getCachedHistorySnapshot,
  getCachedSettingsSnapshot,
  historyStats,
  patchProgramSettings,
  subscribeFitnessStorage,
  writeProgramSettings,
} from "@/src/fitness/storage";
import type { UserProgramSettings, WorkoutSessionRecord } from "@/src/fitness/types";

/** Stable SSR snapshot — createDefaultSettings() uses Date and must not run each render. */
const SERVER_SETTINGS_SNAPSHOT = JSON.stringify(
  createDefaultSettings(new Date("2026-01-01T00:00:00.000Z")),
);
const SERVER_HISTORY_SNAPSHOT = "[]";

function getServerSettingsSnapshot() {
  return SERVER_SETTINGS_SNAPSHOT;
}

function getServerHistorySnapshot() {
  return SERVER_HISTORY_SNAPSHOT;
}

export function useFitnessData() {
  const settingsJson = useSyncExternalStore(
    subscribeFitnessStorage,
    getCachedSettingsSnapshot,
    getServerSettingsSnapshot,
  );
  const historyJson = useSyncExternalStore(
    subscribeFitnessStorage,
    getCachedHistorySnapshot,
    getServerHistorySnapshot,
  );

  const settings = useMemo(
    () => JSON.parse(settingsJson) as UserProgramSettings,
    [settingsJson],
  );
  const history = useMemo(
    () => JSON.parse(historyJson) as WorkoutSessionRecord[],
    [historyJson],
  );
  const stats = useMemo(() => historyStats(history), [history]);

  const updateSettings = useCallback((partial: Partial<UserProgramSettings>) => {
    return patchProgramSettings(partial);
  }, []);

  const replaceSettings = useCallback((next: UserProgramSettings) => {
    writeProgramSettings(next);
  }, []);

  return { settings, history, stats, updateSettings, replaceSettings };
}
