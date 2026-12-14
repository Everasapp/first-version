/**
 * Privacy & Terms copy grounded in the current EverasFit implementation.
 * Blocks marked [DA CONFERMARE] must be reviewed by Marina / legal counsel
 * before treating this text as a final privacy notice or contract.
 *
 * Publication: draft pending Marina approval — not a definitive legal notice yet.
 */

/** Technical draft online for review; not approved as final legal text. */
export const LEGAL_PUBLICATION_STATUS = "draft_pending_approval" as const;

export const LEGAL_PENDING_NOTICE =
  "BOZZA IN ATTESA DI APPROVAZIONE. Alcune sezioni sono contrassegnate [DA CONFERMARE]: richiedono conferma di Marina o verifica legale prima della pubblicazione definitiva. Non inventiamo titolare, periodi di conservazione o dichiarazioni di conformità.";

export const LEGAL_LAST_REVIEWED = "2026-12-14";

export type LegalSection = {
  title: string;
  paragraphs: string[];
  pending?: boolean;
};

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: "Chi fornisce EverasFit",
    pending: true,
    paragraphs: [
      "[DA CONFERMARE] Indicare la ragione sociale / nome del titolare del trattamento, sede legale, contatti (email) e, se nominato, il DPO.",
      "Il servizio EverasFit è disponibile all’indirizzo https://fit.everas.it.",
    ],
  },
  {
    title: "Dati che raccogliamo (stato attuale del prodotto)",
    paragraphs: [
      "Account e contatto: nome, indirizzo email, preferenza newsletter (opt-in esplicito), preferenza «resta connessa».",
      "Verifica accesso: codice OTP a 6 cifre inviato via email (Resend). Il codice è temporaneo; la sessione è gestita con cookie HttpOnly sul dominio fit.everas.it.",
      "Profilo di allenamento (dispositivo e, se colleghi l’account, sincronizzazione): fascia d’età, fase della vita facoltativa (es. menopausa), altezza e peso facoltativi, livello di esperienza dichiarato, livello di programma scelto, obiettivi, attrezzatura, giorni/orari di allenamento, durata preferita della sessione, preferenze promemoria.",
      "Attività: storico allenamenti (esercizi, serie, feedback di difficoltà facoltativo), camminate (passi, stime distanza/calorie se disponibili), progressi e sessioni interrotte salvate per ripresa.",
      "Dispositivo: preferenze audio di Evera, preferenze musica di allenamento, eventuale sottoscrizione Web Push per i promemoria (endpoint e chiavi push), dati tecnici necessari al funzionamento della PWA.",
    ],
  },
  {
    title: "Dati relativi alla salute e al benessere",
    paragraphs: [
      "Alcuni dati (peso, altezza, fase della vita, obiettivi legati a forza/ossa/composizione, feedback di allenamento) possono essere considerati dati particolari connessi alla salute o al benessere, a seconda della normativa applicabile.",
      "Li usiamo solo per personalizzare allenamenti fitness e stime (es. camminata), non per diagnosi, terapie o programmi riabilitativi. EverasFit non è uno strumento medico.",
      "[DA CONFERMARE] Confermare la base giuridica (es. consenso esplicito) e il testo del consenso da mostrare in registrazione per questi dati.",
    ],
    pending: true,
  },
  {
    title: "Perché li usiamo",
    paragraphs: [
      "Creare e proteggere l’account (OTP, sessione).",
      "Generare e adattare il programma di allenamento e le stime di attività.",
      "Sincronizzare profilo e storico tra dispositivi quando l’account è collegato.",
      "Inviare promemoria di allenamento solo se li attivi.",
      "Inviare novità via email solo se acconsenti alla newsletter.",
      "Migliorare affidabilità del servizio (log tecnici minimi lato server in caso di errori).",
    ],
  },
  {
    title: "Dove sono conservati",
    paragraphs: [
      "Sul tuo dispositivo: profilo e storico in archiviazione locale del browser / PWA (uso offline).",
      "Su Cloudflare (piano Free): database D1 everas-fit-leads per utenti, sessioni, OTP, sync JSON, lead newsletter e sottoscrizioni push; Workers che espongono le API dell’app.",
      "Email OTP: inviate tramite Resend (chiave API lato server). [DA CONFERMARE] Confermare il ruolo di Resend come responsabile del trattamento e il link alla loro informativa.",
      "Le immagini e gli asset statici sono serviti insieme all’app su Cloudflare.",
    ],
  },
  {
    title: "Sincronizzazione e trasferimenti",
    paragraphs: [
      "Con account verificato, il client può inviare e ricevere un pacchetto JSON di profilo e attività (sync push/pull) per allineare più dispositivi.",
      "[DA CONFERMARE] Indicare se i dati restano nello Spazio economico europeo / nelle regioni Cloudflare usate in produzione e se esistono trasferimenti extra-UE con garanzie.",
    ],
    pending: true,
  },
  {
    title: "Conservazione",
    pending: true,
    paragraphs: [
      "OTP e rate-limit di autenticazione sono pensati come dati a breve durata tecnica.",
      "Sessione cookie: durata configurata lato prodotto (indicativamente fino a 30 giorni se «resta connessa»).",
      "[DA CONFERMARE] Definire i periodi di conservazione di account, sync, lead newsletter e log, e le regole di cancellazione automatica.",
    ],
  },
  {
    title: "Come cancellare i dati",
    paragraphs: [
      "Dal Profilo puoi cancellare profilo e storico su questo browser.",
      "Con account autenticato è disponibile l’eliminazione account via API dedicata: rimuove utente, sync remoto e sottoscrizioni push collegate in D1.",
      "Puoi esportare un backup JSON prima di cancellare.",
      "[DA CONFERMARE] Confermare il processo di richiesta diritti (accesso, rettifica, opposizione, reclamo al Garante) e il contatto dedicato.",
    ],
  },
  {
    title: "Diritti e minori",
    pending: true,
    paragraphs: [
      "EverasFit è pensata per persone adulte (18+).",
      "[DA CONFERMARE] Elenco diritti GDPR/applicabili e modalità di esercizio.",
    ],
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    title: "Oggetto del servizio",
    paragraphs: [
      "EverasFit è un’applicazione di fitness e benessere con guida vocale (Evera), programmi di allenamento personalizzati, camminate e strumenti di progresso.",
      "Non fornisce consulenza medica, diagnosi o riabilitazione.",
    ],
  },
  {
    title: "Account e accesso",
    paragraphs: [
      "L’accesso avviene con email e codice OTP. Sei responsabile della riservatezza della casella email usata per ricevere i codici.",
      "Puoi uscire dall’account e cancellare i dati come descritto nell’Informativa privacy.",
    ],
  },
  {
    title: "Uso corretto e sicurezza",
    paragraphs: [
      "Ascolta il corpo: interrompi gli esercizi in caso di dolore, vertigini o malessere e consulta un professionista sanitario se necessario.",
      "L’utente è responsabile di scegliere un livello e una durata compatibili con la propria condizione.",
      "EverasFit può proporre un livello o una durata, ma la decisione finale resta tua.",
    ],
  },
  {
    title: "Contenuti e disponibilità",
    paragraphs: [
      "Programmi, voci, musica e funzioni possono evolvere. Alcune funzioni dipendono dalla connessione, dalle autorizzazioni del dispositivo (notifiche, sensori) e dai limiti del piano Cloudflare Free.",
      "[DA CONFERMARE] Eventuali condizioni commerciali, abbonamenti o garanzie quando il prodotto sarà a pagamento.",
    ],
    pending: true,
  },
  {
    title: "Limitazione di responsabilità",
    pending: true,
    paragraphs: [
      "[DA CONFERMARE] Testo legale su limitazioni di responsabilità, legge applicabile e foro competente.",
    ],
  },
  {
    title: "Modifiche",
    paragraphs: [
      "Possiamo aggiornare questi termini per riflettere cambiamenti del prodotto. La data di revisione in pagina indica l’ultima bozza pubblicata.",
      "[DA CONFERMARE] Modalità di notifica agli utenti in caso di modifiche sostanziali.",
    ],
    pending: true,
  },
];
