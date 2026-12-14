import { AppShell } from "@/src/components/layout/AppShell";
import { LegalDocument } from "@/src/components/legal/LegalDocument";
import { PRIVACY_SECTIONS } from "@/src/content/legal";

export default function PrivacyPage() {
  return (
    <AppShell>
      <LegalDocument
        title="Informativa sulla privacy"
        intro="Questa pagina descrive i dati effettivamente gestiti da EverasFit oggi (account, profilo fitness, sync, promemoria e storico), con evidenza delle parti che richiedono ancora conferma legale."
        sections={PRIVACY_SECTIONS}
        otherHref="/termini"
        otherLabel="Termini e condizioni di utilizzo"
      />
    </AppShell>
  );
}
