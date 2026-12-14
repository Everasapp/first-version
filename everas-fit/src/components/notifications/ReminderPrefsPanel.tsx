"use client";

import { Bell, BellOff } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { PRODUCT } from "@/src/content/product";
import { type PushSupport } from "@/src/lib/notifications/pushClient";
import {
  LEAD_OPTIONS,
  type ReminderPrefs,
} from "@/src/lib/notifications/reminderPrefs";
import { requestOpenInstallBanner } from "@/src/lib/pwa/install";

export type ReminderPrefsPanelProps = {
  prefs: ReminderPrefs;
  permission: NotificationPermission | "unsupported";
  support: PushSupport;
  busy?: boolean;
  /** Show test-notification button (Profile). */
  showTestButton?: boolean;
  title?: string;
  description?: string;
  status?: string | null;
  error?: string | null;
  onToggleEnabled: (enabled: boolean) => void;
  onToggleLead: (leadMinutes: number) => void;
  onTest?: () => void;
};

/**
 * Shared reminder preference UI for Profile and onboarding schedule step.
 * Preference (enabled) is distinct from device push activation.
 */
export function ReminderPrefsPanel({
  prefs,
  permission,
  support,
  busy = false,
  showTestButton = false,
  title = "Ricordami di allenarmi",
  description = `Evera ti avviserà quando sarà il momento del tuo allenamento, aiutandoti a mantenere una routine costante.`,
  status,
  error,
  onToggleEnabled,
  onToggleLead,
  onTest,
}: ReminderPrefsPanelProps) {
  const activeDevice =
    prefs.enabled && support.ok && permission === "granted";

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-[rgb(139_92_246_/_16%)] p-2">
          {activeDevice ? (
            <Bell className="size-4 text-[var(--ef-secondary)]" aria-hidden />
          ) : (
            <BellOff className="size-4 text-[var(--ef-text-secondary)]" aria-hidden />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-[var(--ef-text)]">{title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ef-text-secondary)]">
            {description}
          </p>
        </div>
      </div>

      {!support.ok && support.reason === "ios_install_required" ? (
        <div className="space-y-2 rounded-xl bg-[var(--ef-elevated)] px-3 py-3 text-xs text-[var(--ef-text-secondary)]">
          <p>
            {prefs.enabled
              ? `Preferenza salvata. Su iPhone/iPad installa ${PRODUCT.name} sulla schermata Home, poi apri l’app installata per autorizzare le notifiche.`
              : support.message}
          </p>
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

      {prefs.enabled && support.ok && permission !== "granted" ? (
        <p className="text-xs text-[var(--ef-text-secondary)]">
          Preferenza attiva: serve ancora l’autorizzazione alle notifiche su questo
          dispositivo.
        </p>
      ) : null}

      <label className="flex min-h-[44px] items-center justify-between gap-3 text-sm text-[var(--ef-text)]">
        <span>Attiva promemoria</span>
        <input
          type="checkbox"
          className="size-5 accent-[var(--ef-primary)]"
          checked={prefs.enabled}
          disabled={busy || (!support.ok && support.reason === "unsupported")}
          onChange={(event) => onToggleEnabled(event.target.checked)}
        />
      </label>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ef-text-secondary)]">
          Quando avvisarti
        </p>
        <label className="flex min-h-[40px] items-center justify-between gap-3 text-sm text-[var(--ef-text)]">
          <span>All&apos;orario dell&apos;allenamento</span>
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
              onChange={() => onToggleLead(lead)}
            />
          </label>
        ))}
      </div>

      {showTestButton && onTest ? (
        <Button
          variant="secondary"
          disabled={busy || (!support.ok && support.reason !== "ios_install_required")}
          onClick={onTest}
        >
          Invia notifica di prova
        </Button>
      ) : null}

      {status ? <p className="text-xs text-[var(--ef-primary)]">{status}</p> : null}
      {error ? <p className="text-xs text-[var(--ef-error)]">{error}</p> : null}
    </div>
  );
}
