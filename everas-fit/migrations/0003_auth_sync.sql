-- Account auth + offline-first sync (Cloudflare D1 Free).
-- No passwords: email OTP. Health/training payloads stored as JSON blobs per user.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  email_verified_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS auth_otps (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  code_hash TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'login',
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  consumed_at TEXT
);

CREATE INDEX IF NOT EXISTS auth_otps_email_idx ON auth_otps (email);
CREATE INDEX IF NOT EXISTS auth_otps_expires_idx ON auth_otps (expires_at);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  user_agent TEXT,
  revoked_at TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS user_sync (
  user_id TEXT PRIMARY KEY NOT NULL,
  profile_json TEXT NOT NULL DEFAULT '{}',
  profile_updated_at TEXT NOT NULL,
  program_settings_json TEXT NOT NULL DEFAULT '{}',
  program_settings_updated_at TEXT NOT NULL,
  workout_history_json TEXT NOT NULL DEFAULT '[]',
  workout_history_updated_at TEXT NOT NULL,
  walk_history_json TEXT NOT NULL DEFAULT '[]',
  walk_history_updated_at TEXT NOT NULL,
  audio_prefs_json TEXT NOT NULL DEFAULT '{}',
  audio_prefs_updated_at TEXT NOT NULL,
  reminder_prefs_json TEXT NOT NULL DEFAULT '{}',
  reminder_prefs_updated_at TEXT NOT NULL,
  live_pointers_json TEXT NOT NULL DEFAULT '{}',
  live_pointers_updated_at TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  bucket_key TEXT PRIMARY KEY NOT NULL,
  window_start TEXT NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0
);

-- Link Web Push subscriptions to authenticated users (nullable for legacy rows).
ALTER TABLE push_subscriptions ADD COLUMN user_id TEXT;
CREATE INDEX IF NOT EXISTS push_subs_user_idx ON push_subscriptions (user_id);
