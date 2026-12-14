export type ReminderKind = "primary" | "secondary";

export type ScheduleSlotWire = {
  /** Monday=0 … Sunday=6 (EverasFit week). */
  d: number;
  /** HH:mm local */
  t: string;
  k: ReminderKind;
};

export type ReminderLeadMinutes = 0 | 5 | 10 | 15 | 30;

export type DueReminder = {
  key: string;
  kind: ReminderKind;
  lead: number;
  time: string;
  title: string;
  body: string;
  url: string;
};

export type PushSubscriptionRow = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  timezone: string;
  schedule_json: string;
  lead_minutes: string;
  enabled: number;
  workout_label: string;
  completed_primary: string | null;
  completed_secondary: string | null;
  last_sent_key: string | null;
  next_fire_at: string | null;
};
