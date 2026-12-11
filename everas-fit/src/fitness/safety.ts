export const SAFETY_SYMPTOMS = [
  {
    id: "chest-pain",
    label: "Dolore al petto o pressione toracica",
  },
  {
    id: "unusual-breathlessness",
    label: "Affanno anomalo a riposo o per sforzi lievi",
  },
  {
    id: "dizziness",
    label: "Vertigini o sensazione di svenimento",
  },
  {
    id: "unexplained-pain",
    label: "Dolore acuto articolare o muscolare non spiegato",
  },
] as const;

export const SAFETY_STOP_MESSAGE =
  "Non iniziare o interrompi subito l'allenamento. Contatta un professionista sanitario. EverasFit non fornisce diagnosi né trattamenti medici.";

export const SAFETY_PAIN_MESSAGE =
  "Ho messo in pausa l'esercizio per il segnale di dolore. Fermati, riposa e se il dolore continua rivolgiti a un professionista sanitario. Questo programma non è riabilitazione.";

export const SAFETY_INTRO =
  "Prima di allenarti, un controllo rapido di idoneità. Se hai sintomi importanti, è meglio non iniziare oggi.";
