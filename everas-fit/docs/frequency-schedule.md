# Frequenza personalizzabile (1–14 sessioni)

## Modello

- Griglia settimanale completa (7 giorni).
- Per giorno: **0** riposo · **1** sessione · **2** sessioni.
- Totale sessioni: **1–14**.
- Orari indipendenti per 1ª e 2ª sessione.
- `weeklyFrequency` viene **derivato** dal calendario al salvataggio (migrazione profili legacy senza nuovo onboarding).

## Engine

- Solo le sessioni **primary** avanzano il ciclo delle 7.
- La **2ª sessione** (Beginner: mobilità/stretching/respirazione) non avanza il cursore.
- Ad alto volume: overlay di recupero attivo tra sessioni intense, senza resettare il ciclo.

## UI

- Onboarding: step unico «Frequenza e calendario» (`WeekScheduleEditor`).
- Profilo: stesso editor, modificabile in qualsiasi momento.
- Home: due slot giornalieri con stato completamento indipendente.
