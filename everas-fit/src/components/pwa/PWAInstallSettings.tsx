"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import {
  clearInstallDismiss,
  isStandaloneDisplay,
  requestOpenInstallBanner,
  wasPwaMarkedInstalled,
} from "@/src/lib/pwa/install";
import { PRODUCT } from "@/src/content/product";

export function PWAInstallSettings() {
  const [standalone, setStandalone] = useState(false);
  const [marked, setMarked] = useState(false);

  useEffect(() => {
    setStandalone(isStandaloneDisplay());
    setMarked(wasPwaMarkedInstalled());
  }, []);

  if (standalone || marked) {
    return (
      <Card className="space-y-2 p-4">
        <p className="text-sm font-semibold text-[var(--ef-text)]">
          {PRODUCT.name} installata
        </p>
        <p className="text-xs text-[var(--ef-text-secondary)]">
          Stai usando l&apos;app in modalità indipendente. Profilo, storico e
          camminate restano salvati localmente su questo dispositivo.
        </p>
      </Card>
    );
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-[rgb(34_211_197_/_14%)] p-2">
          <Download className="size-4 text-[var(--ef-primary)]" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--ef-text)]">
            Installa {PRODUCT.name}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ef-text-secondary)]">
            Su Android: apri in Chrome → menu ⋮ → Installa app / Aggiungi a
            schermata Home. I dati restano su questo dispositivo: usa Esporta
            profilo se cambi telefono.
          </p>
        </div>
      </div>
      <Button
        variant="secondary"
        onClick={() => {
          clearInstallDismiss();
          requestOpenInstallBanner();
        }}
      >
        Installa {PRODUCT.name}
      </Button>
    </Card>
  );
}
