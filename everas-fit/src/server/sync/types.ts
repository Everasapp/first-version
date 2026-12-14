export type SyncCollectionKey =
  | "profile"
  | "programSettings"
  | "workoutHistory"
  | "walkHistory"
  | "audioPrefs"
  | "reminderPrefs"
  | "livePointers";

export type SyncEnvelope = {
  profile?: unknown;
  profileUpdatedAt?: string;
  programSettings?: unknown;
  programSettingsUpdatedAt?: string;
  workoutHistory?: unknown;
  workoutHistoryUpdatedAt?: string;
  walkHistory?: unknown;
  walkHistoryUpdatedAt?: string;
  audioPrefs?: unknown;
  audioPrefsUpdatedAt?: string;
  reminderPrefs?: unknown;
  reminderPrefsUpdatedAt?: string;
  livePointers?: unknown;
  livePointersUpdatedAt?: string;
};

export type UserSyncRow = {
  user_id: string;
  profile_json: string;
  profile_updated_at: string;
  program_settings_json: string;
  program_settings_updated_at: string;
  workout_history_json: string;
  workout_history_updated_at: string;
  walk_history_json: string;
  walk_history_updated_at: string;
  audio_prefs_json: string;
  audio_prefs_updated_at: string;
  reminder_prefs_json: string;
  reminder_prefs_updated_at: string;
  live_pointers_json: string;
  live_pointers_updated_at: string;
  revision: number;
  updated_at: string;
};
