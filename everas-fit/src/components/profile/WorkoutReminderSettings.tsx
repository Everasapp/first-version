"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { PRODUCT } from "@/src/content/product";
import {
  detectPushSupport,
  sendTestPush,
  syncPushWithServer,
} from "@/src/lib/notifications/pushClient";
import {
  LEAD_OPTIONS,
  readReminderPrefs,
  writeReminderPrefs,
  type ReminderPrefs,
} from "@/src/lib/notifications/reminderPrefs";
import {
  getNotificationPermission,
  requestNotificationPermission,
} from "@/src/lib/notifications/workoutReminder";
import { requestOpenInstallBanner } from "@/src/lib/pwa/install";
import { levelLabel } from "@/src/profile/labels";
import type { UserProfile } from "@/src/profile/types";

type Props = {
  profile: UserProfile;
  workoutLabel?: string;
};

export function WorkoutReminderSettings({ profile, workoutLabel }: Props) {
  const [prefs, setPrefs] = useState<ReminderPrefs>(() => readReminderPrefs());
  const [permission, setPermission] = useState(getNotificationPermission);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const support = useMemo(() => detectPushSupport(), []);

  const label =
    workoutLabel?.trim() ||
    `Total Body — ${levelLabel(profile.level)}`;

  useEffect(() => {
    setPermission(getNotificationPermission());
  }, []);

  const persist = async (next: ReminderPrefs) => {
    setBusy(true);
    setError(null);
    setStatus(null);
    writeReminderPrefs(next);
    setPrefs(next);
    const result = await syncPushWithServer({
      profile,
      prefs: next,
      workoutLabel: label,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error || "Salvataggio non riuscito.");
      return;
    }
    setStatus(
      next.enabled
        ? "Promemoria salvati. Riceverai avvisi anche a app chiusa, dove supportato."
        : "Promemoria disattivati.",
    );
  };

  const toggleEnabled = async (enabled: boolean) => {
    if (enabled) {
      if (!support.ok) {
        setError(support.message);
        return;
      }
      const perm = await requestNotificationPermission();
      setPermission(perm);
      if (perm !== "granted") {
        setError(
          perm === "denied"
            ? "Notifiche non autorizzate. Puoi riattivarle dalle impostazioni del dispositivo."
            : "Autorizzazione non concessa.",
        );
        return;
      }
    }
    await persist({ ...prefs, enabled });
  };

  const toggleLead = async (lead: number) => {
    const has = prefs.leadMinutes.includes(lead);
    const leadMinutes = has
      ? prefs.leadMinutes.filter((n) => n !== lead)
      : [...prefs.leadMinutes, lead];
    if (!leadMinutes.includes(0)) leadMinutes.unshift(0);
    await persist({ ...prefs, leadMinutes: [...new Set(leadMinutes)].sort((a, b) => a - b) });
  };

  const onTest = async () => {
    setBusy(true);
    setError(null);
    setStatus(null);
    if (!prefs.enabled) {
      await toggleEnabled(true);
    }
    const result = await sendTestPush(label);
    setBusy(false);
    if (!result.ok) {
      setError(result.error || "Prova non riuscita.");
      return;
    }
    setStatus("Notifica di prova inviata. Controlla le notifiche del dispositivo.");
  };

  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-[rgb(139_92_246_/_16%)] p-2">
          {prefs.enabled && permission === "granted" ? (
            <Bell className="size-4 text-[var(--ef-secondary)]" aria-hidden />
          ) : (
            <BellOff className="size-4 text-[var(--ef-text-secondary)]" aria-hidden />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-[var(--ef-text)]">
            Promemoria allenamenti
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ef-text-secondary)]">
            Evera ti ricorda nei giorni e agli orari del tuo programma. Non è obbligatorio
            per usare {PRODUCT.name}. L&apos;orario può variare di qualche minuto in base al
            sistema operativo.
          </p>
        </div>
      </div>

      {!support.ok && support.reason === "ios_install_required" ? (
        <div className="space-y-2 rounded-xl bg-[var(--ef-elevated)] px-3 py-3 text-xs text-[var(--ef-text-secondary)]">
          <p>{support.message}</p>
          <Button variant="secondary" onClick={() => requestOpenInstallBanner()}>
            Installa {PRODUCT.name}
          </Button>
        </div>
      ) : null}

      {!support.ok && support.reason === "unsupported" ? (
        <p className="text-xs text-[var(--ef-text-secondary)]">{support.message}</p>
      ) : null}

      {permission === "denied" ? (
        <p className="text-xs text-[var(--ef-error)]">
          Notifiche disattivate o non autorizzate sul dispositivo.
        </p>
      ) : null}

      <label className="flex min-h-[44px] items-center justify-between gap-3 text-sm text-[var(--ef-text)]">
        <span>Attiva promemoria</span>
        <input
          type="checkbox"
          className="size-5 accent-[var(--ef-primary)]"
          checked={prefs.enabled}
          disabled={busy || (!support.ok && support.reason === "unsupported")}
          onChange={(event) => void toggleEnabled(event.target.checked)}
        />
      </label>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ef-text-secondary)]">
          Quando avvisarti
        </p>
        <label className="flex min-h-[40px] items-center justify-between gap-3 text-sm text-[var(--ef-text)]">
          <span>All&apos;orario programmato</span>
          <input
            type="checkbox"
            className="size-4 accent-[var(--ef-primary)]"
            checked
            disabled
            readOnly
          />
        </label>
        {LEAD_OPTIONS.map((lead) => (
          <label
            key={lead}
            className="flex min-h-[40px] items-center justify-between gap-3 text-sm text-[var(--ef-text)]"
          >
            <span>{lead} minuti prima</span>
            <input
              type="checkbox"
              className="size-4 accent-[var(--ef-primary)]"
              checked={prefs.leadMinutes.includes(lead)}
              disabled={busy || !prefs.enabled}
              onChange={() => void toggleLead(lead)}
            />
          </label>
        ))}
      </div>

      <Button
        variant="secondary"
        disabled={busy || (!support.ok && support.reason !== "ios_install_required")}
        onClick={() => void onTest()}
      >
        Invia notifica di prova
      </Button>

      {status ? <p className="text-xs text-[var(--ef-primary)]">{status}</p> : null}
      {error ? <p className="text-xs text-[var(--ef-error)]">{error}</p> : null}
    </Card>
  );
}
