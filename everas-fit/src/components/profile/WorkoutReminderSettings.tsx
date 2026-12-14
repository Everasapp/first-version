"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/src/components/ui/Card";
import { ReminderPrefsPanel } from "@/src/components/notifications/ReminderPrefsPanel";
import { PRODUCT } from "@/src/content/product";
import {
  detectPushSupport,
  sendTestPush,
  syncPushWithServer,
} from "@/src/lib/notifications/pushClient";
import {
  readReminderPrefs,
  writeReminderPrefs,
  type ReminderPrefs,
} from "@/src/lib/notifications/reminderPrefs";
import {
  getNotificationPermission,
  requestNotificationPermission,
} from "@/src/lib/notifications/workoutReminder";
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

  const persistPreference = (next: ReminderPrefs) => {
    writeReminderPrefs(next);
    setPrefs(next);
  };

  const persistAndSync = async (next: ReminderPrefs) => {
    setBusy(true);
    setError(null);
    setStatus(null);
    persistPreference(next);

    if (!next.enabled) {
      if (support.ok) {
        await syncPushWithServer({
          profile,
          prefs: next,
          workoutLabel: label,
        });
      }
      setBusy(false);
      setStatus("Promemoria disattivati.");
      return;
    }

    if (!support.ok) {
      setBusy(false);
      if (support.reason === "ios_install_required") {
        setStatus(
          `Preferenza salvata. Installa ${PRODUCT.name} sulla Home e riapri l’app per attivare le notifiche.`,
        );
        return;
      }
      setError(support.message);
      return;
    }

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
      "Promemoria salvati. Riceverai avvisi anche a app chiusa, dove supportato.",
    );
  };

  const toggleEnabled = async (enabled: boolean) => {
    if (enabled) {
      if (!support.ok && support.reason === "unsupported") {
        setError(support.message);
        return;
      }
      if (support.ok) {
        const perm = await requestNotificationPermission();
        setPermission(perm);
        if (perm !== "granted") {
          // Keep preference if user wanted it but denied — still save as preferred?
          // Spec: explicit interaction; if denied, show error and don't force enabled.
          setError(
            perm === "denied"
              ? "Notifiche non autorizzate. Puoi riattivarle dalle impostazioni del dispositivo."
              : "Autorizzazione non concessa.",
          );
          return;
        }
      }
    }
    await persistAndSync({ ...prefs, enabled });
  };

  const toggleLead = async (lead: number) => {
    const has = prefs.leadMinutes.includes(lead);
    const leadMinutes = has
      ? prefs.leadMinutes.filter((n) => n !== lead)
      : [...prefs.leadMinutes, lead];
    if (!leadMinutes.includes(0)) leadMinutes.unshift(0);
    await persistAndSync({
      ...prefs,
      leadMinutes: [...new Set(leadMinutes)].sort((a, b) => a - b),
    });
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
      <ReminderPrefsPanel
        prefs={prefs}
        permission={permission}
        support={support}
        busy={busy}
        showTestButton
        title="Promemoria allenamenti"
        description={`Evera ti ricorda nei giorni e agli orari del tuo programma. Non è obbligatorio per usare ${PRODUCT.name}. L'orario può variare di qualche minuto in base al sistema operativo.`}
        status={status}
        error={error}
        onToggleEnabled={(enabled) => void toggleEnabled(enabled)}
        onToggleLead={(lead) => void toggleLead(lead)}
        onTest={() => void onTest()}
      />
    </Card>
  );
}
