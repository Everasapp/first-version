import { AppShell } from "@/src/components/layout/AppShell";
import { LegalDocument } from "@/src/components/legal/LegalDocument";
import { TERMS_SECTIONS } from "@/src/content/legal";

export default function TerminiPage() {
  return (
    <AppShell>
      <LegalDocument
        title="Termini e condizioni di utilizzo"
        intro="Condizioni d’uso di EverasFit come applicazione di fitness e benessere. Le sezioni marcate richiedono conferma prima di valere come contratto definitivo."
        sections={TERMS_SECTIONS}
        otherHref="/privacy"
        otherLabel="Informativa sulla privacy"
      />
    </AppShell>
  );
}
