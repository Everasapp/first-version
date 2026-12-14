"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/src/components/layout/AppShell";
import { DemoGate } from "@/src/components/layout/DemoGate";
import { ProfileEditor } from "@/src/components/profile/ProfileEditor";
import { EveraAudioPreferences } from "@/src/components/evera/EveraAudioPreferences";
import { PWAInstallSettings } from "@/src/components/pwa/PWAInstallSettings";
import { AccountSection } from "@/src/components/auth/AccountSection";
import { WorkoutReminderSettings } from "@/src/components/profile/WorkoutReminderSettings";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { PRODUCT } from "@/src/content/product";
import { it } from "@/src/i18n/it";
import { useDemoSession } from "@/src/hooks/useDemoSession";
import { useUserProfile } from "@/src/hooks/useUserProfile";

export default function ProfiloPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const { exitDemo } = useDemoSession();
  const {
    ready,
    profile,
    stayLoggedIn,
    setStayLoggedIn,
    saveProfile,
    clearProfile,
    exportJson,
    importJson,
  } = useUserProfile();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!ready) {
    return (
      <DemoGate>
        <AppShell>
          <LoadingState label={it.common.loading} />
        </AppShell>
      </DemoGate>
    );
  }

  if (!profile) {
    return (
      <DemoGate>
        <AppShell>
          <Card className="space-y-3 p-5">
            <p className="text-sm text-[var(--ef-text-secondary)]">
              Nessun profilo registrato. Riprendi la configurazione del tuo profilo per
              personalizzare il programma.
            </p>
            <Button onClick={() => router.push("/onboarding")}>
              Riprendi la configurazione
            </Button>
          </Card>
        </AppShell>
      </DemoGate>
    );
  }

  const downloadExport = () => {
    try {
      const bundle = exportJson(true);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `everasfit-profilo-${profile.name.trim() || "export"}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setStatus("Export scaricato.");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export non riuscito.");
    }
  };

  const onImportFile = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      importJson(parsed, true);
      setStatus("Profilo importato su questo browser.");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import non riuscito.");
    }
  };

  const eraseEverything = () => {
    const confirmed = window.confirm(
      "Vuoi cancellare il profilo e lo storico allenamenti su questo browser? L'operazione non si può annullare.",
    );
    if (!confirmed) return;
    clearProfile(true);
    exitDemo();
    router.replace("/");
  };

  return (
    <DemoGate>
      <AppShell>
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 lg:max-w-5xl">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ef-text)]">
              {it.profile.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--ef-text-secondary)]">{it.profile.subtitle}</p>
          </div>

          <AccountSection />

          <Card className="space-y-3 p-4">
            <p className="text-sm leading-relaxed text-[var(--ef-text-secondary)]">
              Con l&apos;account sincronizzato, profilo e storico ti seguono su altri dispositivi.
              Resta comunque un salvataggio locale per l&apos;uso offline. Export/import è il
              backup manuale di emergenza.
            </p>
            <label className="flex min-h-[44px] items-start gap-3 text-sm text-[var(--ef-text)]">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-[var(--ef-primary)]"
                checked={stayLoggedIn}
                onChange={(event) => setStayLoggedIn(event.target.checked)}
              />
              <span>
                <strong className="font-semibold">Resta connessa</strong> su questo dispositivo.
                Se la disattivi, alla chiusura del browser dovrai rifare l&apos;accesso.
              </span>
            </label>
          </Card>

          <ProfileEditor
            key={`${profile.id}-${profile.updatedAt}`}
            profile={profile}
            onSave={saveProfile}
          />

          <EveraAudioPreferences />

          <WorkoutReminderSettings profile={profile} />

          <PWAInstallSettings />

          <Card className="space-y-3 p-5">
            <h2 className="text-base font-semibold text-[var(--ef-text)]">
              Backup locale
            </h2>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={downloadExport}>
                Esporta profilo e storico
              </Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                Importa da file
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(event) => {
                  void onImportFile(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
              />
            </div>
            {status ? <p className="text-sm text-[var(--ef-primary)]">{status}</p> : null}
            {error ? <p className="text-sm text-[var(--ef-error)]">{error}</p> : null}
          </Card>

          <Card className="space-y-3 p-5">
            <h2 className="text-base font-semibold text-[var(--ef-text)]">
              Privacy e condizioni
            </h2>
            <p className="text-sm text-[var(--ef-text-secondary)]">{PRODUCT.disclaimer}</p>
            <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
              Le pagine legali sono bozze tecniche in attesa della tua approvazione
              definitiva. Le sezioni [DA CONFERMARE] non sono ancora vincolanti.
            </p>
            <div className="flex flex-wrap gap-3 text-sm">
              <Link href="/privacy" className="font-semibold text-[var(--ef-primary)]">
                Informativa privacy (bozza)
              </Link>
              <Link href="/termini" className="font-semibold text-[var(--ef-primary)]">
                Termini di utilizzo (bozza)
              </Link>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
              Per eliminare l&apos;account remoto e tutti i dati collegati usa{" "}
              <strong className="font-semibold text-[var(--ef-text)]">
                Elimina account e dati
              </strong>{" "}
              nella sezione Account sopra (con conferma esplicita). Qui puoi solo svuotare
              i dati salvati su questo browser.
            </p>
            <Button variant="danger" onClick={eraseEverything}>
              Cancella solo dati locali su questo browser
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                exitDemo();
                router.push("/");
              }}
            >
              {it.profile.exitDemo}
            </Button>
          </Card>
        </div>
      </AppShell>
    </DemoGate>
  );
}
