-- Web Push workout reminders (Cloudflare D1 Free).
-- No email/name/profile body: only push endpoint keys + schedule clocks.

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Europe/Rome',
  -- Compact schedule: [{"d":0,"t":"18:30","k":"primary"}, ...] Mon=0..Sun=6
  schedule_json TEXT NOT NULL DEFAULT '[]',
  -- Comma-separated lead minutes, always includes 0 when enabled (e.g. "0,15,30")
  lead_minutes TEXT NOT NULL DEFAULT '0',
  enabled INTEGER NOT NULL DEFAULT 1,
  -- Short label for notification body (e.g. "Total Body A — Intermedio")
  workout_label TEXT NOT NULL DEFAULT '',
  -- Local dates YYYY-MM-DD when kinds were completed (skip further reminders that day)
  completed_primary TEXT,
  completed_secondary TEXT,
  -- Dedupe key of last successful send
  last_sent_key TEXT,
  -- Next candidate fire as ISO UTC (index for cron)
  next_fire_at TEXT,
  updated_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS push_subs_due_idx
  ON push_subscriptions (enabled, next_fire_at);

CREATE INDEX IF NOT EXISTS push_subs_enabled_idx
  ON push_subscriptions (enabled);
