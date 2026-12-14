"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { mondayFirstIndex } from "@/src/demo/dashboard";
import { expandWeekSchedule } from "@/src/profile/schedule";
import type { UserProfile } from "@/src/profile/types";
import {
  alreadyFiredToday,
  clearSnooze,
  dayKey,
  getNotificationPermission,
  markFiredToday,
  msUntilTimeToday,
  readSnoozeUntil,
  requestNotificationPermission,
  showWorkoutNotification,
  snoozeFor,
  type ReminderSlot,
  type SnoozeMinutes,
  SNOOZE_MINUTES,
} from "@/src/lib/notifications/workoutReminder";

export type ReminderPromptState =
  | { kind: "idle" }
  | { kind: "permission" }
  | {
      kind: "due";
      slot: ReminderSlot;
      title: string;
      levelLabel?: string;
      sessionLabel?: string;
      focusLabel?: string;
      durationMin?: number;
    };

export type ReminderContext = {
  title: string;
  levelLabel: string;
  sessionLabel: string;
  focusLabel: string;
  durationMin: number;
};

function slotsForToday(profile: UserProfile | null): ReminderSlot[] {
  if (!profile) return [];
  const today = mondayFirstIndex(new Date()) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const slot = expandWeekSchedule(profile.schedule).find((s) => s.dayOfWeek === today);
  if (!slot || slot.sessionsOnDay === 0) return [];
  const list: ReminderSlot[] = [
    {
      label: "Sessione principale",
      time: slot.preferredTime,
      kind: "primary",
    },
  ];
  if (slot.sessionsOnDay === 2 && slot.secondaryPreferredTime) {
    list.push({
      label: "Sessione leggera",
      time: slot.secondaryPreferredTime,
      kind: "secondary_mobility",
    });
  }
  return list;
}

export function useWorkoutReminder(
  profile: UserProfile | null,
  context: ReminderContext,
) {
  const [prompt, setPrompt] = useState<ReminderPromptState>({ kind: "idle" });
  const [permission, setPermission] = useState(getNotificationPermission);
  const timersRef = useRef<number[]>([]);
  const contextRef = useRef(context);

  useEffect(() => {
    contextRef.current = context;
  }, [context]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const openDue = useCallback((slot: ReminderSlot) => {
    const ctx = contextRef.current;
    setPrompt({
      kind: "due",
      slot,
      title: ctx.title || "Allenamento EverasFit",
      levelLabel: ctx.levelLabel,
      sessionLabel: ctx.sessionLabel,
      focusLabel: ctx.focusLabel,
      durationMin: ctx.durationMin,
    });
  }, []);

  const fireSlot = useCallback(
    async (slot: ReminderSlot) => {
      const key = `${dayKey()}-${slot.kind}-${slot.time}`;
      if (alreadyFiredToday(key, dayKey())) return;
      const snoozeUntil = readSnoozeUntil();
      if (snoozeUntil && Date.now() < snoozeUntil) return;

      const ctx = contextRef.current;
      markFiredToday(key, dayKey());
      await showWorkoutNotification({
        title: "È ora di allenarti! 💪",
        body: ctx.title
          ? `${ctx.title}. Evera ti aspetta per il tuo allenamento di oggi. Sei pronta?`
          : "Evera ti aspetta per il tuo allenamento di oggi. Sei pronta?",
        tag: `everasfit-${slot.kind}`,
      });
      openDue(slot);
    },
    [openDue],
  );

  const scheduleTimers = useCallback(() => {
    clearTimers();
    if (typeof window === "undefined") return;
    if (getNotificationPermission() !== "granted") return;

    const snoozeUntil = readSnoozeUntil();
    if (snoozeUntil && snoozeUntil > Date.now()) {
      timersRef.current.push(
        window.setTimeout(() => {
          clearSnooze();
          const slots = slotsForToday(profile);
          const next = slots[0];
          if (next) void fireSlot(next);
        }, snoozeUntil - Date.now()),
      );
      return;
    }

    for (const slot of slotsForToday(profile)) {
      const delta = msUntilTimeToday(slot.time);
      if (delta == null) continue;
      const key = `${dayKey()}-${slot.kind}-${slot.time}`;
      if (alreadyFiredToday(key, dayKey())) continue;

      // Fire if within the last 2 minutes or exactly due; otherwise schedule ahead.
      if (delta <= 0 && delta > -2 * 60_000) {
        void fireSlot(slot);
        continue;
      }
      if (delta > 0 && delta < 24 * 60 * 60_000) {
        timersRef.current.push(
          window.setTimeout(() => {
            void fireSlot(slot);
          }, delta),
        );
      }
    }
  }, [clearTimers, fireSlot, profile]);

  useEffect(() => {
    const bootId = window.setTimeout(() => {
      scheduleTimers();
    }, 0);
    const onVis = () => {
      if (document.visibilityState !== "visible") return;
      setPermission(getNotificationPermission());
      scheduleTimers();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearTimeout(bootId);
      clearTimers();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [clearTimers, scheduleTimers]);

  const enableReminders = useCallback(async () => {
    const next = await requestNotificationPermission();
    setPermission(next);
    setPrompt({ kind: "idle" });
    if (next === "granted") scheduleTimers();
    return next;
  }, [scheduleTimers]);

  const acceptReminder = useCallback(() => {
    clearSnooze();
    setPrompt({ kind: "idle" });
  }, []);

  const dismissReminder = useCallback(() => {
    setPrompt({ kind: "idle" });
  }, []);

  const snoozeReminder = useCallback(
    (minutes: SnoozeMinutes) => {
      snoozeFor(minutes);
      setPrompt({ kind: "idle" });
      scheduleTimers();
    },
    [scheduleTimers],
  );

  return {
    prompt,
    permission,
    snoozeOptions: SNOOZE_MINUTES,
    enableReminders,
    acceptReminder,
    dismissReminder,
    snoozeReminder,
    setPrompt,
  };
}
