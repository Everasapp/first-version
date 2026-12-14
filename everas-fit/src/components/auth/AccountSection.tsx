"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import {
  deleteAccountRemote,
  fetchAuthMe,
  logoutRemote,
  type AuthUser,
} from "@/src/lib/auth/client";
import {
  clearLocalAccountData,
  readSyncMeta,
  saveLocalBackup,
} from "@/src/lib/sync/localBundle";
import { syncNow } from "@/src/lib/sync/engine";
import { AuthEmailPanel } from "@/src/components/auth/AuthEmailPanel";
import { useDemoSession } from "@/src/hooks/useDemoSession";

export function AccountSection() {
  const router = useRouter();
  const { exitDemo } = useDemoSession();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [meta, setMeta] = useState(readSyncMeta);

  useEffect(() => {
    void fetchAuthMe().then((result) => {
      setUser(result.user);
      setReady(true);
      setMeta(readSyncMeta());
    });
  }, []);

  if (!ready) {
    return (
      <Card className="p-4 text-sm text-[var(--ef-text-secondary)]">
        Caricamento account…
      </Card>
    );
  }

  if (!user) {
    return (
      <Card className="space-y-3 p-4">
        <h2 className="text-base font-semibold text-[var(--ef-text)]">Account</h2>
        <p className="text-xs text-[var(--ef-text-secondary)]">
          Non sei connessa. Accedi con email e codice per ritrovare i dati su altri
          dispositivi.
        </p>
        {showLogin ? (
          <AuthEmailPanel
            mode="login"
            title="Accedi"
            subtitle="Ti inviamo un codice a 6 cifre. Nessuna password."
            onSuccess={(next) => {
              setUser(next);
              setShowLogin(false);
              setMeta(readSyncMeta());
              setStatus("Accesso riuscito. Dati sincronizzati.");
            }}
            onCancel={() => setShowLogin(false)}
          />
        ) : (
          <Button variant="secondary" onClick={() => setShowLogin(true)}>
            Accedi al tuo account
          </Button>
        )}
        {status ? <p className="text-xs text-[var(--ef-primary)]">{status}</p> : null}
      </Card>
    );
  }

  return (
    <Card className="space-y-3 p-4">
      <h2 className="text-base font-semibold text-[var(--ef-text)]">Account</h2>
      <div className="space-y-1 text-sm text-[var(--ef-text)]">
        <p>
          <span className="text-[var(--ef-text-secondary)]">Email verificata · </span>
          {user.email}
        </p>
        <p className="text-xs text-[var(--ef-text-secondary)]">
          Ultima sincronizzazione:{" "}
          {meta.lastSyncedAt
            ? new Date(meta.lastSyncedAt).toLocaleString("it-IT")
            : "non ancora"}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            setError(null);
            void syncNow(user).then((result) => {
              setBusy(false);
              setMeta(readSyncMeta());
              if (!result.ok) {
                setError(result.error || "Sync non riuscita.");
                return;
              }
              setStatus(
                result.conflicts?.length
                  ? `Sincronizzato (revisioni unite: ${result.conflicts.length}).`
                  : "Sincronizzazione completata.",
              );
            });
          }}
        >
          Sincronizza ora
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void (async () => {
              saveLocalBackup();
              await syncNow(user).catch(() => null);
              await logoutRemote();
              clearLocalAccountData();
              exitDemo();
              setBusy(false);
              router.replace("/");
            })();
          }}
        >
          Esci dall&apos;account
        </Button>
        <Button
          variant="danger"
          disabled={busy}
          onClick={() => {
            const ok = window.confirm(
              "Eliminare definitivamente l'account e i dati remoti? Esporta prima un backup se ti serve.",
            );
            if (!ok) return;
            setBusy(true);
            void (async () => {
              saveLocalBackup();
              const result = await deleteAccountRemote();
              if (!result.ok) {
                setBusy(false);
                setError(result.error || "Eliminazione non riuscita.");
                return;
              }
              clearLocalAccountData();
              exitDemo();
              setBusy(false);
              router.replace("/");
            })();
          }}
        >
          Elimina account
        </Button>
      </div>

      {status ? <p className="text-xs text-[var(--ef-primary)]">{status}</p> : null}
      {error ? <p className="text-xs text-[var(--ef-error)]">{error}</p> : null}
    </Card>
  );
}
