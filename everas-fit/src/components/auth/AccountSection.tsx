"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { Modal } from "@/src/components/ui/Modal";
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

const DELETE_CONFIRM_WORD = "ELIMINA";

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
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTyped, setDeleteTyped] = useState("");

  useEffect(() => {
    void fetchAuthMe().then((result) => {
      setUser(result.user);
      setReady(true);
      setMeta(readSyncMeta());
    });
  }, []);

  const closeDeleteModal = () => {
    if (busy) return;
    setDeleteOpen(false);
    setDeleteTyped("");
  };

  const runDeleteAccount = async () => {
    if (deleteTyped.trim().toUpperCase() !== DELETE_CONFIRM_WORD) {
      setError(`Digita ${DELETE_CONFIRM_WORD} per confermare.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      saveLocalBackup();
      if (user) {
        const result = await deleteAccountRemote();
        if (!result.ok) {
          setError(result.error || "Eliminazione account remoto non riuscita.");
          setBusy(false);
          return;
        }
      }
      clearLocalAccountData();
      exitDemo();
      setDeleteOpen(false);
      setDeleteTyped("");
      setBusy(false);
      router.replace("/");
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Eliminazione non riuscita.");
    }
  };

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
        {error ? <p className="text-xs text-[var(--ef-error)]">{error}</p> : null}
      </Card>
    );
  }

  return (
    <>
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
        </div>

        <div className="space-y-2 rounded-[1rem] border border-[rgb(248_113_113_/_35%)] p-3">
          <p className="text-sm font-semibold text-[var(--ef-text)]">
            Elimina account e dati
          </p>
          <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
            Rimuove l&apos;account remoto (utente, sync, promemoria push) e i dati locali su
            questo dispositivo (profilo, allenamenti, camminate). L&apos;operazione non si può
            annullare. Esporta un backup prima, se ti serve.
          </p>
          <Button
            variant="danger"
            disabled={busy}
            onClick={() => {
              setError(null);
              setDeleteTyped("");
              setDeleteOpen(true);
            }}
          >
            Elimina account e dati
          </Button>
        </div>

        {status ? <p className="text-xs text-[var(--ef-primary)]">{status}</p> : null}
        {error && !deleteOpen ? (
          <p className="text-xs text-[var(--ef-error)]">{error}</p>
        ) : null}
      </Card>

      <Modal open={deleteOpen} title="Conferma eliminazione" onClose={closeDeleteModal}>
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-[var(--ef-text-secondary)]">
            Stai per eliminare in modo permanente l&apos;account{" "}
            <strong className="text-[var(--ef-text)]">{user.email}</strong> e i relativi dati
            su server e su questo dispositivo.
          </p>
          <Input
            label={`Digita ${DELETE_CONFIRM_WORD} per confermare`}
            value={deleteTyped}
            autoComplete="off"
            onChange={(event) => setDeleteTyped(event.target.value)}
          />
          {error ? <p className="text-xs text-[var(--ef-error)]">{error}</p> : null}
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={closeDeleteModal} disabled={busy}>
              Annulla
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              disabled={busy || deleteTyped.trim().toUpperCase() !== DELETE_CONFIRM_WORD}
              onClick={() => void runDeleteAccount()}
            >
              {busy ? "Eliminazione…" : "Conferma eliminazione"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
